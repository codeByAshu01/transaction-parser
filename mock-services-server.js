const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const pdfParse = require('pdf-parse');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const PostgresDatabase = require('./postgres-database');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3001;

// Initialize database
let db;
(async () => {
    try {
        db = new PostgresDatabase();
        await db.connect();
        console.log('✅ PostgreSQL Database connected');
    } catch (error) {
        console.error('❌ Failed to connect to PostgreSQL:', error);
        process.exit(1);
    }
})();

// JWT secret
const JWT_SECRET = 'your-super-secret-jwt-key-for-development';

// CORS configuration
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// File upload configuration
const upload = multer({
  storage: multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
      const timestamp = Date.now();
      cb(null, `statement-${timestamp}-${file.originalname}`);
    }
  }),
  limits: { 
    fileSize: 50 * 1024 * 1024, // 50MB
    fieldSize: 10 * 1024 * 1024, // 10MB for text fields
    fields: 10 // Allow up to 10 fields
  },
  fileFilter: (req, file, cb) => {
    // Accept PDF, CSV, and Excel files
    if (file.mimetype === 'application/pdf' || 
        file.mimetype === 'text/csv' || 
        file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'application/vnd.ms-excel' ||
        file.mimetype === 'text/plain') { // Allow text files for testing
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, CSV, and Excel files are allowed.'), false);
    }
  }
});

// Ensure uploads directory exists
fs.ensureDirSync('./uploads');

// Error handling middleware for multer
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    console.error('❌ Multer error:', error.message);
    return res.status(400).json({ 
      message: 'File upload error', 
      error: error.message 
    });
  } else if (error) {
    console.error('❌ General error:', error.message);
    return res.status(500).json({ 
      message: 'Server error', 
      error: error.message 
    });
  }
  next();
});

// Helper function to extract ICICI Bank transactions (multi-line format)
function extractICICITransactions(lines) {
  const transactions = [];
  let currentTransaction = null;
  let inTransactionTable = false;
  
  console.log('🏦 Processing ICICI Bank statement with multi-line format');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check if we're entering the transaction table
    if (line.includes('DATEMODE**PARTICULARSDEPOSITSWITHDRAWALSBALANCE')) {
      inTransactionTable = true;
      console.log(`📋 Transaction table starts at line ${i + 1}`);
      continue;
    }
    
    // Skip if not in transaction table
    if (!inTransactionTable) {
      continue;
    }
    
    // Check for date pattern (DD-MM-YYYY)
    const dateMatch = line.match(/^(\d{2}-\d{2}-\d{4})/);
    if (dateMatch) {
      // Save previous transaction if exists
      if (currentTransaction && currentTransaction.amount > 0) {
        transactions.push(currentTransaction);
        console.log(`✅ Extracted ICICI transaction: ${currentTransaction.description_clean} | ${currentTransaction.amount} | ${currentTransaction.transaction_type}`);
      }
      
      // Start new transaction
      currentTransaction = {
        transaction_id: uuidv4(),
        account_id: uuidv4(),
        transaction_date: dateMatch[1].split('-').reverse().join('-'), // Convert DD-MM-YYYY to YYYY-MM-DD
        description_raw: '',
        description_clean: '',
        amount: 0,
        transaction_type: 'DEBIT',
        category: '',
        is_upi: false,
        created_at: new Date()
      };
      
      // Check if this line has mode and particulars
      const modeMatch = line.match(/^(\d{2}-\d{2}-\d{4})\s+(\w+)\s+(.+)/);
      if (modeMatch) {
        const [, date, mode, particulars] = modeMatch;
        currentTransaction.description_raw = particulars.trim();
        currentTransaction.description_clean = cleanDescription(particulars.trim());
        currentTransaction.is_upi = mode.toLowerCase().includes('upi') || particulars.toLowerCase().includes('upi');
        currentTransaction.category = categorizeTransaction(particulars.trim());
      }
      
      // Check for amount on same line
      const amountMatch = line.match(/(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)$/);
      if (amountMatch) {
        const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
        if (amount > 0) {
          currentTransaction.amount = amount;
          currentTransaction.transaction_type = 'CREDIT';
        }
      }
    } else if (currentTransaction) {
      // This is a continuation line for the current transaction
      
      // Check for mode and particulars
      const modeMatch = line.match(/^(\w+)\s+(.+)/);
      if (modeMatch && !currentTransaction.description_raw) {
        const [, mode, particulars] = modeMatch;
        currentTransaction.description_raw = particulars.trim();
        currentTransaction.description_clean = cleanDescription(particulars.trim());
        currentTransaction.is_upi = mode.toLowerCase().includes('upi') || particulars.toLowerCase().includes('upi');
        currentTransaction.category = categorizeTransaction(particulars.trim());
      } else if (!currentTransaction.description_raw) {
        // Just add to description
        currentTransaction.description_raw += ' ' + line.trim();
        currentTransaction.description_clean = cleanDescription(currentTransaction.description_raw.trim());
        currentTransaction.is_upi = line.toLowerCase().includes('upi');
        currentTransaction.category = categorizeTransaction(currentTransaction.description_raw.trim());
      }
      
      // Check for amounts (deposits/withdrawals)
      const depositMatch = line.match(/(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*$/);
      if (depositMatch) {
        const amount = parseFloat(depositMatch[1].replace(/,/g, ''));
        if (amount > 0) {
          currentTransaction.amount = amount;
          currentTransaction.transaction_type = 'CREDIT';
        }
      }
      
      // Check for withdrawal amounts (negative or debit)
      const withdrawalMatch = line.match(/(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*$/);
      if (withdrawalMatch && !currentTransaction.amount) {
        const amount = parseFloat(withdrawalMatch[1].replace(/,/g, ''));
        if (amount > 0) {
          currentTransaction.amount = amount;
          currentTransaction.transaction_type = 'DEBIT';
        }
      }
    }
  }
  
  // Add the last transaction if exists
  if (currentTransaction && currentTransaction.amount > 0) {
    transactions.push(currentTransaction);
    console.log(`✅ Extracted ICICI transaction: ${currentTransaction.description_clean} | ${currentTransaction.amount} | ${currentTransaction.transaction_type}`);
  }
  
  console.log(`📊 Total ICICI transactions extracted: ${transactions.length}`);
  return transactions;
}

// Helper function to extract transactions from PDF text
function extractTransactionsFromText(text, bankName = 'unknown', transactionType = 'bank') {
  const lines = text.split('\n').filter(line => line.trim());
  const transactions = [];
  
  console.log(`🔍 Parsing ${bankName} ${transactionType} statement with`, lines.length, 'lines');
  
  // Special handling for ICICI Bank multi-line format
  if (bankName.toLowerCase() === 'icici') {
    return extractICICITransactions(lines);
  }
  
  // Bank-specific parsing patterns
  let bankPattern = null;
  
  if (bankName.toLowerCase() === 'icici') {
    // ICICI Bank specific transaction table parsing - multiple patterns for different formats
    // Pattern 1: Standard ICICI format with date, description, deposits, withdrawals, balance
    const iciciPattern1 = /(\d{2}-\d{2}-\d{4})\s+(.+?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/;
    
    // Pattern 2: ICICI format with date, description, amount, type
    const iciciPattern2 = /(\d{2}-\d{2}-\d{4})\s+(.+?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+(DEBIT|CREDIT)/i;
    
    // Pattern 3: ICICI format with date, description, amount
    const iciciPattern3 = /(\d{2}-\d{2}-\d{4})\s+(.+?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/;
    
    // Pattern 4: ICICI format with date, mode, particulars, deposits, withdrawals, balance
    const iciciPattern4 = /(\d{2}-\d{2}-\d{4})\s+(\w+)\s+(.+?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/;
    
    bankPattern = { iciciPattern1, iciciPattern2, iciciPattern3, iciciPattern4 };
  } else if (bankName.toLowerCase() === 'hdfc') {
    // HDFC Bank pattern: Date | Description | Debit | Credit | Balance
    bankPattern = /(\d{2}\/\d{2}\/\d{4})\s+(.+?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/;
  } else if (bankName.toLowerCase() === 'sbi') {
    // SBI pattern: Date | Description | Withdrawal | Deposit | Balance
    bankPattern = /(\d{2}-\d{2}-\d{4})\s+(.+?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/;
  }
  
  // Use bank-specific pattern if available, otherwise use ICICI pattern as fallback
  const fallbackPattern = /(\d{2}-\d{2}-\d{4})\s+(.+?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/;
  
  for (const line of lines) {
    let transactionMatch = null;
    
      // Handle ICICI Bank specific parsing with multi-line format
  if (bankName.toLowerCase() === 'icici') {
    // ICICI uses multi-line format, so we need to process differently
    // Skip this line-by-line processing for ICICI
    continue;
  } else {
    // Use single pattern for other banks
    transactionMatch = line.match(bankPattern || fallbackPattern);
  }
    
    if (transactionMatch) {
      let date, particulars, amount, transactionType, deposits, withdrawals, balance;
      
      // Handle different ICICI patterns
      if (bankName.toLowerCase() === 'icici' && typeof bankPattern === 'object') {
        // Pattern 1: date, description, deposits, withdrawals, balance
        if (transactionMatch.length === 6 && transactionMatch[3] !== undefined && transactionMatch[4] !== undefined) {
          [, date, particulars, deposits, withdrawals, balance] = transactionMatch;
          
          // Skip balance forward entries
          if (particulars.toLowerCase().includes('b/f') || particulars.toLowerCase().includes('balance forward')) {
            continue;
          }
          
          // Determine transaction type and amount
          if (deposits && parseFloat(deposits.replace(/,/g, '')) > 0) {
            amount = parseFloat(deposits.replace(/,/g, ''));
            transactionType = 'CREDIT';
          } else if (withdrawals && parseFloat(withdrawals.replace(/,/g, '')) > 0) {
            amount = parseFloat(withdrawals.replace(/,/g, ''));
            transactionType = 'DEBIT';
          }
        }
        // Pattern 2: date, description, amount, type
        else if (transactionMatch.length === 5 && transactionMatch[4]) {
          [, date, particulars, amount, transactionType] = transactionMatch;
          amount = parseFloat(amount.replace(/,/g, ''));
        }
        // Pattern 3: date, description, amount
        else if (transactionMatch.length === 4) {
          [, date, particulars, amount] = transactionMatch;
          amount = parseFloat(amount.replace(/,/g, ''));
          transactionType = amount > 0 ? 'CREDIT' : 'DEBIT';
          amount = Math.abs(amount);
        }
        // Pattern 4: date, mode, particulars, deposits, withdrawals, balance
        else if (transactionMatch.length === 7) {
          [, date, , particulars, deposits, withdrawals, balance] = transactionMatch;
          
          // Skip balance forward entries
          if (particulars.toLowerCase().includes('b/f') || particulars.toLowerCase().includes('balance forward')) {
            continue;
          }
          
          // Determine transaction type and amount
          if (deposits && parseFloat(deposits.replace(/,/g, '')) > 0) {
            amount = parseFloat(deposits.replace(/,/g, ''));
            transactionType = 'CREDIT';
          } else if (withdrawals && parseFloat(withdrawals.replace(/,/g, '')) > 0) {
            amount = parseFloat(withdrawals.replace(/,/g, ''));
            transactionType = 'DEBIT';
          }
        }
      } else {
        // Handle other banks with standard pattern
        [, date, particulars, deposits, withdrawals, balance] = transactionMatch;
        
        // Skip balance forward entries
        if (particulars.toLowerCase().includes('b/f') || particulars.toLowerCase().includes('balance forward')) {
          continue;
        }
        
        // Determine transaction type and amount
        if (deposits && parseFloat(deposits.replace(/,/g, '')) > 0) {
          amount = parseFloat(deposits.replace(/,/g, ''));
          transactionType = 'CREDIT';
        } else if (withdrawals && parseFloat(withdrawals.replace(/,/g, '')) > 0) {
          amount = parseFloat(withdrawals.replace(/,/g, ''));
          transactionType = 'DEBIT';
        }
      }
      
      // Skip if no valid amount
      if (!amount || amount === 0) {
        continue;
      }
      
      // Convert date format from DD-MM-YYYY to YYYY-MM-DD
      const dateParts = date.split('-');
      const formattedDate = `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`;
      
      const transaction = {
        transaction_id: uuidv4(),
        account_id: uuidv4(),
        transaction_date: formattedDate,
        description_raw: particulars.trim(),
        description_clean: cleanDescription(particulars.trim()),
        amount: amount,
        transaction_type: transactionType,
        category: categorizeTransaction(particulars.trim()),
        is_upi: particulars.toLowerCase().includes('upi'),
        created_at: new Date()
      };
      
      transactions.push(transaction);
      console.log(`✅ Extracted ${bankName} ${transactionType} transaction:`, transaction.description_clean, transaction.amount, transaction.transaction_type);
      continue;
    }
    
    // Fallback patterns for other formats
    // Pattern 1: Date | Description | Amount | Type
    transactionMatch = line.match(/(\d{4}-\d{2}-\d{2})\s*\|\s*(.+?)\s*\|\s*([+-]?\d+\.?\d*)\s*\|\s*(DEBIT|CREDIT)/i);
    
    // Pattern 2: Date Description Amount (common bank format)
    if (!transactionMatch) {
      transactionMatch = line.match(/(\d{2}\/\d{2}\/\d{4})\s+(.+?)\s+([+-]?\d+\.?\d*)/i);
    }
    
    // Pattern 3: Date Description Amount Type
    if (!transactionMatch) {
      transactionMatch = line.match(/(\d{4}-\d{2}-\d{2})\s+(.+?)\s+([+-]?\d+\.?\d*)\s+(DEBIT|CREDIT)/i);
    }
    
    // Pattern 4: Just look for amounts in lines with dates
    if (!transactionMatch) {
      const dateMatch = line.match(/(\d{4}-\d{2}-\d{2})/);
      const amountMatch = line.match(/([+-]?\d+\.?\d*)/);
      if (dateMatch && amountMatch) {
        const description = line.replace(dateMatch[0], '').replace(amountMatch[0], '').trim();
        if (description.length > 3) {
          transactionMatch = [null, dateMatch[0], description, amountMatch[0], parseFloat(amountMatch[0]) > 0 ? 'CREDIT' : 'DEBIT'];
        }
      }
    }
    
    if (transactionMatch) {
      const [, date, description, amount, type] = transactionMatch;
      const cleanDesc = description.trim();
      
      // Skip if description is too short or looks like a header
      if (cleanDesc.length < 3 || cleanDesc.toLowerCase().includes('date') || cleanDesc.toLowerCase().includes('description')) {
        continue;
      }
      
      const transaction = {
        transaction_id: uuidv4(),
        account_id: uuidv4(),
        transaction_date: date,
        description_raw: cleanDesc,
        description_clean: cleanDescription(cleanDesc),
        amount: Math.abs(parseFloat(amount.replace(/[^\d.-]/g, ''))),
        transaction_type: type ? type.toUpperCase() : (parseFloat(amount) > 0 ? 'CREDIT' : 'DEBIT'),
        category: categorizeTransaction(cleanDesc),
        is_upi: cleanDesc.toLowerCase().includes('upi'),
        created_at: new Date()
      };
      
      transactions.push(transaction);
      console.log('✅ Extracted transaction:', transaction.description_clean, transaction.amount, transaction.transaction_type);
    }
  }
  
  console.log(`📊 Total transactions extracted: ${transactions.length}`);
  return transactions;
}

function cleanDescription(description) {
  // Clean up common UPI descriptions
  if (description.includes('UPI/PAY/')) {
    const parts = description.split('/');
    if (parts.length >= 3) {
      return parts[2]; // Extract merchant name
    }
  }
  return description;
}

function categorizeTransaction(description) {
  const desc = description.toLowerCase();
  if (desc.includes('amazon') || desc.includes('flipkart')) return 'Shopping';
  if (desc.includes('zomato') || desc.includes('swiggy')) return 'Food';
  if (desc.includes('uber') || desc.includes('ola')) return 'Transport';
  if (desc.includes('salary') || desc.includes('credit')) return 'Income';
  if (desc.includes('fuel') || desc.includes('petrol')) return 'Fuel';
  return 'Other';
}

// PDF parsing function
async function parsePDF(filePath, password = null) {
  try {
    const dataBuffer = await fs.readFile(filePath);
    
    // Try different parsing options
    let data;
    try {
      data = await pdfParse(dataBuffer, { password });
    } catch (parseError) {
      // If parsing fails, try without password
      if (password) {
        console.log('⚠️  PDF parsing with password failed, trying without password...');
        data = await pdfParse(dataBuffer);
      } else {
        throw parseError;
      }
    }
    
    console.log(`📄 PDF parsed successfully: ${data.numpages} pages, ${data.text.length} characters`);
    console.log('📝 First 200 characters:', data.text.substring(0, 200));
    
    return {
      success: true,
      text: data.text,
      pageCount: data.numpages
    };
  } catch (error) {
    console.error('❌ PDF parsing error:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// Routes

// User registration
app.post('/users/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Check if user already exists
    const existingUser = await db.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    
    // Create user in database
    await db.createUser(userId, email, hashedPassword);
    
    res.status(201).json({
      user: {
        user_id: userId,
        email,
        created_at: new Date()
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Registration failed' });
  }
});

// User login
app.post('/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await db.getUserByEmail(email);
    
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { sub: user.user_id, email: user.email },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    
    res.json({
      accessToken: token,
      refreshToken: token, // Simplified for testing
      user: {
        user_id: user.user_id,
        email: user.email,
        created_at: user.created_at
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed' });
  }
});

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid token' });
    }
    req.user = user;
    next();
  });
}

// File upload and processing
app.post('/statements/upload', authenticateToken, upload.single('statement'), async (req, res) => {
  try {
    console.log('📤 Upload request received');
    console.log('📁 File:', req.file ? req.file.originalname : 'No file');
    console.log('📝 Body fields:', Object.keys(req.body));
    
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    const transactionType = req.body.transactionType;
    const bankName = req.body.bankName;
    
    if (!transactionType || !bankName) {
      return res.status(400).json({ message: 'Transaction type and bank name are required' });
    }
    
    console.log(`📊 Processing ${transactionType} statement from ${bankName}`);
    
    const jobId = `job_${Date.now()}_${uuidv4().substring(0, 8)}`;
    const userId = req.user?.sub || uuidv4();
    
    // Create job in database with additional metadata
    await db.createJob(jobId, userId, req.file.originalname, req.file.path);
    
    // Process the file asynchronously
    setTimeout(async () => {
      try {
        await db.updateJobStatus(jobId, 'PROCESSING', `Processing ${transactionType} statement from ${bankName}...`);
        
        let extractedTransactions = [];
        
        if (req.file.mimetype === 'application/pdf') {
          const password = req.body.password || null;
          const result = await parsePDF(req.file.path, password);
          
          if (result.success) {
            // Use bank-specific parsing if available
            extractedTransactions = extractTransactionsFromText(result.text, bankName, transactionType);
            await db.updateJobStatus(jobId, 'COMPLETED', `${bankName} ${transactionType} statement parsed successfully. Extracted ${extractedTransactions.length} transactions from ${result.pageCount} pages.`);
          } else {
            await db.updateJobStatus(jobId, 'FAILED', `PDF parsing failed: ${result.error}`);
          }
        } else if (req.file.mimetype === 'text/csv') {
          const csvContent = await fs.readFile(req.file.path, 'utf8');
          extractedTransactions = extractTransactionsFromText(csvContent, bankName, transactionType);
          await db.updateJobStatus(jobId, 'COMPLETED', `${bankName} ${transactionType} statement parsed successfully. Extracted ${extractedTransactions.length} transactions.`);
        }
        
        if (extractedTransactions.length > 0) {
          // Store transactions in database
          for (const txn of extractedTransactions) {
            txn.user_id = userId;
            await db.createTransaction(txn);
          }
          console.log(`✅ Stored ${extractedTransactions.length} ${bankName} ${transactionType} transactions in database`);
        } else {
          // Fallback: Create some sample transactions if parsing fails
          console.log(`⚠️  No transactions extracted from ${bankName} ${transactionType} statement, creating sample data...`);
          const sampleTransactions = [
            {
              transaction_id: uuidv4(),
              user_id: userId,
              account_id: uuidv4(),
              transaction_date: '2023-01-01',
              description_raw: `${bankName.toUpperCase()}/UPI/PAY/AMAZON/123456789`,
              description_clean: 'Amazon',
              amount: 1500.00,
              transaction_type: 'DEBIT',
              category: 'Shopping',
              is_upi: true
            },
            {
              transaction_id: uuidv4(),
              user_id: userId,
              account_id: uuidv4(),
              transaction_date: '2023-01-02',
              description_raw: `${bankName.toUpperCase()}/SALARY/CREDIT/COMPANY`,
              description_clean: 'Salary',
              amount: 50000.00,
              transaction_type: 'CREDIT',
              category: 'Income',
              is_upi: false
            },
            {
              transaction_id: uuidv4(),
              user_id: userId,
              account_id: uuidv4(),
              transaction_date: '2023-01-03',
              description_raw: `${bankName.toUpperCase()}/UPI/PAY/ZOMATO/456789123`,
              description_clean: 'Zomato',
              amount: 500.00,
              transaction_type: 'DEBIT',
              category: 'Food',
              is_upi: true
            }
          ];
          
          // Store sample transactions in database
          for (const txn of sampleTransactions) {
            await db.createTransaction(txn);
          }
          
          await db.updateJobStatus(jobId, 'COMPLETED', `${bankName} ${transactionType} statement parsing completed with sample data (${sampleTransactions.length} transactions). Original parsing failed.`);
          console.log(`✅ Stored ${sampleTransactions.length} sample ${bankName} ${transactionType} transactions in database`);
        }
        
      } catch (error) {
        console.error('Processing error:', error);
        await db.updateJobStatus(jobId, 'FAILED', `Processing failed: ${error.message}`);
      }
    }, 2000);
    
    res.status(202).json({
      jobId,
      status: 'QUEUED',
      message: 'File uploaded successfully. Processing started.'
    });
  } catch (error) {
    res.status(500).json({ message: 'Upload failed: ' + error.message });
  }
});

// Get job status
app.get('/statements/jobs/:jobId', authenticateToken, async (req, res) => {
  const { jobId } = req.params;
  const job = await db.getJob(jobId);
  
  if (!job) {
    return res.status(404).json({ message: 'Job not found' });
  }
  
  res.json({
    jobId: job.job_id,
    status: job.status,
    createdAt: job.created_at,
    updatedAt: job.updated_at,
    message: job.message
  });
});

// Get transactions
app.get('/transactions', authenticateToken, async (req, res) => {
  const userId = req.user?.sub || uuidv4();
  const limit = parseInt(req.query.limit) || 100;
  const offset = parseInt(req.query.offset) || 0;
  
  const userTransactions = await db.getTransactionsByUserId(userId, limit, offset);
  const total = await db.getTransactionCountByUserId(userId);
  
  res.json({
    transactions: userTransactions,
    total: total,
    limit: limit,
    offset: offset
  });
});

// Get transaction statistics
app.get('/transactions/stats', authenticateToken, async (req, res) => {
  const userId = req.user?.sub || uuidv4();
  
  try {
    const stats = await db.getTransactionStats(userId);
    const categories = await db.getCategoryStats(userId);
    const monthlyTrends = await db.getMonthlyTrends(userId);
    const weeklyTrends = await db.getWeeklyTrends(userId);
    const expenseBreakdown = await db.getExpenseBreakdown(userId);
    
    res.json({
      stats,
      categories,
      monthlyTrends,
      weeklyTrends,
      expenseBreakdown
    });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ message: 'Failed to get statistics' });
  }
});

// Get monthly trends
app.get('/transactions/monthly-trends', authenticateToken, async (req, res) => {
  const userId = req.user?.sub || uuidv4();
  
  try {
    const monthlyTrends = await db.getMonthlyTrends(userId);
    res.json({ monthlyTrends });
  } catch (error) {
    console.error('Error getting monthly trends:', error);
    res.status(500).json({ message: 'Failed to get monthly trends' });
  }
});

// Get weekly trends
app.get('/transactions/weekly-trends', authenticateToken, async (req, res) => {
  const userId = req.user?.sub || uuidv4();
  
  try {
    const weeklyTrends = await db.getWeeklyTrends(userId);
    res.json({ weeklyTrends });
  } catch (error) {
    console.error('Error getting weekly trends:', error);
    res.status(500).json({ message: 'Failed to get weekly trends' });
  }
});

// Get expense breakdown
app.get('/transactions/expense-breakdown', authenticateToken, async (req, res) => {
  const userId = req.user?.sub || uuidv4();
  
  try {
    const expenseBreakdown = await db.getExpenseBreakdown(userId);
    res.json({ expenseBreakdown });
  } catch (error) {
    console.error('Error getting expense breakdown:', error);
    res.status(500).json({ message: 'Failed to get expense breakdown' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Mock Services Server' });
});

app.listen(PORT, () => {
  console.log(`🚀 Mock Services Server running on http://localhost:${PORT}`);
  console.log(`📝 This server simulates User Service, Ingestion Service, and Parser Service`);
  console.log(`🔗 API Gateway should be configured to use this server for testing`);
  console.log(`🗄️  Database: PostgreSQL (transaction_parser)`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down Mock Services Server...');
  if (db) await db.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down Mock Services Server...');
  if (db) await db.close();
  process.exit(0);
});

module.exports = app;
