const express = require('express');
const cors = require('cors');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs-extra');
const path = require('path');
const pdfParse = require('pdf-parse');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// File upload configuration
const upload = multer({ 
  storage: multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
      const userId = req.user?.userId || 'anonymous';
      const timestamp = Date.now();
      cb(null, `${userId}-${timestamp}-${file.originalname}`);
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Mock data storage
const users = new Map();
const jobs = new Map();
const transactions = new Map();

// JWT secret
const JWT_SECRET = 'your-secret-key';

// PDF Parsing function
async function parsePDF(filePath, password = null) {
  try {
    const dataBuffer = await fs.readFile(filePath);
    const options = password ? { password } : {};
    
    const data = await pdfParse(dataBuffer, options);
    const text = data.text;
    
    console.log('PDF parsed successfully. Text length:', text.length);
    console.log('First 500 characters:', text.substring(0, 500));
    
    // Extract transactions from PDF text
    const transactions = extractTransactionsFromText(text);
    
    return {
      success: true,
      transactions,
      textLength: text.length,
      pageCount: data.numpages
    };
  } catch (error) {
    console.error('PDF parsing error:', error);
    return {
      success: false,
      error: error.message,
      transactions: []
    };
  }
}

// Extract transactions from PDF text
function extractTransactionsFromText(text) {
  const transactions = [];
  const lines = text.split('\n').filter(line => line.trim());
  
  console.log('Processing', lines.length, 'lines from PDF');
  
  // Common patterns for transaction extraction
  const patterns = [
    // Date + Description + Amount pattern
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(.+?)\s+([\d,]+\.?\d*)/i,
    // UPI pattern
    /UPI\/PAY\/(.+?)\/(\d+)/i,
    // Amount pattern
    /([\d,]+\.?\d*)/,
    // Date pattern
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/
  ];
  
  let transactionCount = 0;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Skip headers and empty lines
    if (!line || line.toLowerCase().includes('date') && line.toLowerCase().includes('description')) {
      continue;
    }
    
    // Look for transaction patterns
    for (const pattern of patterns) {
      const match = line.match(pattern);
      if (match) {
        const transaction = {
          transaction_id: uuidv4(),
          account_id: uuidv4(),
          transaction_date: extractDate(line) || '2023-01-01',
          description_raw: line,
          description_clean: cleanDescription(line),
          amount: extractAmount(line),
          transaction_type: extractTransactionType(line),
          category: categorizeTransaction(line),
          is_upi: line.includes('UPI'),
          created_at: new Date()
        };
        
        // Only add if it looks like a real transaction
        if (transaction.amount && transaction.description_raw.length > 5) {
          transactions.push(transaction);
          transactionCount++;
          
          if (transactionCount % 10 === 0) {
            console.log(`Extracted ${transactionCount} transactions so far...`);
          }
        }
        break;
      }
    }
  }
  
  console.log(`Total transactions extracted: ${transactions.length}`);
  return transactions;
}

// Helper functions for transaction extraction
function extractDate(text) {
  const datePatterns = [
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/,
    /(\d{4}-\d{2}-\d{2})/,
    /(\d{2}\/\d{2}\/\d{4})/
  ];
  
  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1];
    }
  }
  return null;
}

function extractAmount(text) {
  const amountPattern = /([\d,]+\.?\d*)/;
  const match = text.match(amountPattern);
  if (match) {
    const amount = parseFloat(match[1].replace(/,/g, ''));
    return isNaN(amount) ? 0 : amount;
  }
  return 0;
}

function extractTransactionType(text) {
  const lowerText = text.toLowerCase();
  if (lowerText.includes('credit') || lowerText.includes('cr')) {
    return 'CREDIT';
  }
  if (lowerText.includes('debit') || lowerText.includes('dr')) {
    return 'DEBIT';
  }
  // Default to DEBIT for most transactions
  return 'DEBIT';
}

function cleanDescription(text) {
  // Remove common prefixes and clean up description
  let cleaned = text
    .replace(/UPI\/PAY\//g, '')
    .replace(/\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/g, '')
    .replace(/[\d,]+\.?\d*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  // Extract merchant name if possible
  const merchantMatch = cleaned.match(/([A-Za-z]+)/);
  return merchantMatch ? merchantMatch[1] : cleaned;
}

function categorizeTransaction(text) {
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('amazon') || lowerText.includes('flipkart')) {
    return 'Shopping';
  }
  if (lowerText.includes('zomato') || lowerText.includes('swiggy')) {
    return 'Food';
  }
  if (lowerText.includes('uber') || lowerText.includes('ola')) {
    return 'Transport';
  }
  if (lowerText.includes('netflix') || lowerText.includes('spotify')) {
    return 'Entertainment';
  }
  if (lowerText.includes('iocl') || lowerText.includes('hp') || lowerText.includes('bp')) {
    return 'Fuel';
  }
  if (lowerText.includes('salary') || lowerText.includes('credit')) {
    return 'Income';
  }
  
  return 'Other';
}

// Authentication middleware
const authenticateToken = (req, res, next) => {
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
};

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Mock API Server is running' });
});

// Simple test interface endpoint
app.get('/simple', (req, res) => {
  res.sendFile(__dirname + '/simple-test-interface.html');
});

// Swagger UI endpoint
app.get('/api', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Transaction Parser API - Mock Server</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .endpoint { background: #f5f5f5; padding: 20px; margin: 15px 0; border-radius: 8px; border-left: 4px solid #007cba; }
        .method { font-weight: bold; color: #007cba; font-size: 16px; }
        .url { font-family: monospace; background: #e9ecef; padding: 4px 8px; border-radius: 3px; }
        .description { color: #666; margin: 10px 0; }
        .form-group { margin: 15px 0; }
        .form-group label { display: block; margin-bottom: 5px; font-weight: bold; color: #333; }
        .form-group input, .form-group textarea, .form-group select { 
          width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px; 
        }
        .form-group textarea { height: 100px; resize: vertical; }
        .test-btn { 
          background: #28a745; color: white; border: none; padding: 8px 16px; border-radius: 4px; 
          cursor: pointer; margin: 10px 5px 10px 0; font-size: 14px; 
        }
        .test-btn:hover { background: #218838; }
        .test-btn:disabled { background: #6c757d; cursor: not-allowed; }
        .results { margin-top: 30px; }
        .log-entry { 
          margin: 8px 0; padding: 10px; background: #f8f9fa; border-left: 4px solid #007cba; 
          border-radius: 4px; font-family: monospace; font-size: 12px; 
        }
        .success { border-left-color: #28a745; }
        .error { border-left-color: #dc3545; }
        .warning { border-left-color: #ffc107; }
        .tabs { display: flex; border-bottom: 1px solid #ddd; margin-bottom: 20px; }
        .tab { padding: 10px 20px; cursor: pointer; border: 1px solid transparent; }
        .tab.active { background: #007cba; color: white; border-color: #007cba; }
        .tab-content { display: none; }
        .tab-content.active { display: block; }
        .file-input { display: none; }
        .file-label { 
          display: inline-block; padding: 8px 16px; background: #6c757d; color: white; 
          border-radius: 4px; cursor: pointer; 
        }
        .file-label:hover { background: #5a6268; }
      </style>
    </head>
    <body>
      <h1>🧪 Transaction Parser API - Interactive Testing</h1>
      <p>Test the API endpoints with custom data. All data is stored in memory and will be reset when you restart the server.</p>
      
      <div class="tabs">
        <div class="tab active" onclick="showTab('auth')">Authentication</div>
        <div class="tab" onclick="showTab('upload')">File Upload</div>
        <div class="tab" onclick="showTab('transactions')">Transactions</div>
        <div class="tab" onclick="showTab('results')">Results</div>
      </div>
      
      <!-- Authentication Tab -->
      <div id="auth" class="tab-content active">
        <div class="endpoint">
          <div class="method">🔐 Authentication</div>
          <div class="description">Register a new user and login to get JWT token</div>
          
          <div class="form-group">
            <label for="email">Email:</label>
            <input type="email" id="email" value="test@example.com" placeholder="Enter your email">
          </div>
          
          <div class="form-group">
            <label for="password">Password:</label>
            <input type="password" id="password" value="password123" placeholder="Enter your password">
          </div>
          
          <button class="test-btn" onclick="registerUser()">Register User</button>
          <button class="test-btn" onclick="loginUser()">Login User</button>
          <button class="test-btn" onclick="checkAuthStatus()">Check Auth Status</button>
        </div>
      </div>
      
      <!-- File Upload Tab -->
      <div id="upload" class="tab-content">
        <div class="endpoint">
          <div class="method">📁 File Upload & Processing</div>
          <div class="description">Upload a financial statement file and track processing</div>
          
          <div class="form-group">
            <label for="fileType">File Type:</label>
            <select id="fileType" onchange="updateFileContent()">
              <option value="csv">CSV Statement</option>
              <option value="hdfc">HDFC Bank CSV</option>
              <option value="icici">ICICI Bank CSV</option>
              <option value="sbi">SBI Bank CSV</option>
              <option value="custom">Custom CSV</option>
              <option value="pdf">PDF Statement</option>
              <option value="excel">Excel Statement</option>
            </select>
          </div>
          
          <div id="csvSection" class="form-group">
            <label for="fileContent">CSV Content:</label>
            <textarea id="fileContent" placeholder="Enter CSV content here...">Date,Description,Amount,Type
2023-01-01,UPI/PAY/AMAZON/123456789,-1500.00,DEBIT
2023-01-02,UPI/PAY/FLIPKART/987654321,-2500.00,DEBIT
2023-01-03,UPI/PAY/ZOMATO/456789123,-800.00,DEBIT
2023-01-15,SALARY CREDIT,50000.00,CREDIT</textarea>
          </div>
          
          <div id="fileUploadSection" class="form-group" style="display: none;">
            <label for="fileInput">Upload File:</label>
            <input type="file" id="fileInput" accept=".pdf,.xlsx,.xls,.csv">
            <div style="margin-top: 5px; font-size: 12px; color: #666;">
              Supported formats: PDF, Excel (.xlsx, .xls), CSV
            </div>
          </div>
          
          <div id="passwordSection" class="form-group" style="display: none;">
            <label for="pdfPassword">PDF Password (if encrypted):</label>
            <input type="password" id="pdfPassword" placeholder="Enter PDF password if needed">
          </div>
          
          <button class="test-btn" onclick="uploadFile()">Upload File</button>
          <button class="test-btn" onclick="checkJobStatus()">Check Job Status</button>
        </div>
      </div>
      
      <!-- Transactions Tab -->
      <div id="transactions" class="tab-content">
        <div class="endpoint">
          <div class="method">💰 Transaction Retrieval</div>
          <div class="description">Retrieve and filter parsed transactions</div>
          
          <div class="form-group">
            <label for="startDate">Start Date:</label>
            <input type="date" id="startDate" value="2023-01-01">
          </div>
          
          <div class="form-group">
            <label for="endDate">End Date:</label>
            <input type="date" id="endDate" value="2023-01-31">
          </div>
          
          <div class="form-group">
            <label for="category">Category Filter:</label>
            <select id="category">
              <option value="">All Categories</option>
              <option value="Shopping">Shopping</option>
              <option value="Food">Food</option>
              <option value="Fuel">Fuel</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Transport">Transport</option>
            </select>
          </div>
          
          <button class="test-btn" onclick="getTransactions()">Get Transactions</button>
          <button class="test-btn" onclick="getTransactionStats()">Get Statistics</button>
        </div>
      </div>
      
      <!-- Results Tab -->
      <div id="results" class="tab-content">
        <div class="results">
          <h3>📋 Test Results & Logs</h3>
          <button class="test-btn" onclick="clearLogs()">Clear Logs</button>
          <button class="test-btn" onclick="exportResults()">Export Results</button>
          <div id="test-output"></div>
        </div>
      </div>

      <script>
        let authToken = '';
        let currentJobId = '';
        let testResults = [];
        
        function showTab(tabName) {
          // Hide all tab contents
          document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
          });
          
          // Remove active class from all tabs
          document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.remove('active');
          });
          
          // Show selected tab content
          document.getElementById(tabName).classList.add('active');
          
          // Add active class to clicked tab
          event.target.classList.add('active');
        }
        
        function log(message, type = 'info') {
          const output = document.getElementById('test-output');
          const timestamp = new Date().toLocaleTimeString();
          const logClass = type === 'error' ? 'error' : type === 'success' ? 'success' : type === 'warning' ? 'warning' : '';
          output.innerHTML += '<div class="log-entry ' + logClass + '">[' + timestamp + '] ' + message + '</div>';
          output.scrollTop = output.scrollHeight;
          
          // Store in results array
          testResults.push({ timestamp, message, type });
        }
        
        function getInputValue(id) {
          return document.getElementById(id).value;
        }
        
        async function registerUser() {
          const email = getInputValue('email');
          const password = getInputValue('password');
          
          if (!email || !password) {
            log('❌ Please enter both email and password', 'error');
            return;
          }
          
          try {
            const response = await fetch('/v1/auth/register', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
              log('✅ User registered successfully: ' + JSON.stringify(data, null, 2), 'success');
            } else {
              log('❌ Registration failed: ' + data.message, 'error');
            }
          } catch (error) {
            log('❌ Registration error: ' + error.message, 'error');
          }
        }
        
        async function loginUser() {
          const email = getInputValue('email');
          const password = getInputValue('password');
          
          if (!email || !password) {
            log('❌ Please enter both email and password', 'error');
            return;
          }
          
          try {
            const response = await fetch('/v1/auth/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
              authToken = data.access_token;
              log('✅ Login successful! JWT token received', 'success');
              log('🔑 Token: ' + authToken.substring(0, 50) + '...', 'info');
            } else {
              log('❌ Login failed: ' + data.message, 'error');
            }
          } catch (error) {
            log('❌ Login error: ' + error.message, 'error');
          }
        }
        
        function checkAuthStatus() {
          if (authToken) {
            log('✅ Authenticated - Token is valid', 'success');
          } else {
            log('❌ Not authenticated - Please login first', 'warning');
          }
        }
        
                 function updateFileContent() {
           const fileType = getInputValue('fileType');
           const fileContent = document.getElementById('fileContent');
           const csvSection = document.getElementById('csvSection');
           const fileUploadSection = document.getElementById('fileUploadSection');
           const passwordSection = document.getElementById('passwordSection');
           
           const templates = {
             'csv': 'Date,Description,Amount,Type\\n2023-01-01,UPI/PAY/AMAZON/123456789,-1500.00,DEBIT\\n2023-01-02,UPI/PAY/FLIPKART/987654321,-2500.00,DEBIT',
             'hdfc': 'Date,Description,Amount,Type\\n2023-01-01,UPI/PAY/AMAZON/123456789,-1500.00,DEBIT\\n2023-01-02,UPI/PAY/FLIPKART/987654321,-2500.00,DEBIT\\n2023-01-03,UPI/PAY/ZOMATO/456789123,-800.00,DEBIT\\n2023-01-15,SALARY CREDIT,50000.00,CREDIT',
             'icici': 'Date,Description,Amount,Type\\n2023-01-01,UPI/PAY/AMAZON/123456789,-1500.00,DEBIT\\n2023-01-02,UPI/PAY/FLIPKART/987654321,-2500.00,DEBIT\\n2023-01-03,UPI/PAY/ZOMATO/456789123,-800.00,DEBIT\\n2023-01-15,SALARY CREDIT,50000.00,CREDIT',
             'sbi': 'Date,Description,Amount,Type\\n2023-01-01,UPI/PAY/AMAZON/123456789,-1500.00,DEBIT\\n2023-01-02,UPI/PAY/FLIPKART/987654321,-2500.00,DEBIT\\n2023-01-03,UPI/PAY/ZOMATO/456789123,-800.00,DEBIT\\n2023-01-15,SALARY CREDIT,50000.00,CREDIT',
             'custom': ''
           };
           
           // Show/hide sections based on file type
           if (['csv', 'hdfc', 'icici', 'sbi', 'custom'].includes(fileType)) {
             csvSection.style.display = 'block';
             fileUploadSection.style.display = 'none';
             passwordSection.style.display = 'none';
             fileContent.value = templates[fileType] || '';
           } else if (fileType === 'pdf') {
             csvSection.style.display = 'none';
             fileUploadSection.style.display = 'block';
             passwordSection.style.display = 'block';
             document.getElementById('fileInput').accept = '.pdf';
           } else if (fileType === 'excel') {
             csvSection.style.display = 'none';
             fileUploadSection.style.display = 'block';
             passwordSection.style.display = 'none';
             document.getElementById('fileInput').accept = '.xlsx,.xls';
           }
         }
        
                 async function uploadFile() {
           if (!authToken) {
             log('❌ Please login first to get authentication token', 'error');
             return;
           }
           
           const fileType = getInputValue('fileType');
           const password = getInputValue('pdfPassword');
           const fileInput = document.getElementById('fileInput');
           
           try {
             const formData = new FormData();
             
             if (['csv', 'hdfc', 'icici', 'sbi', 'custom'].includes(fileType)) {
               // Handle CSV content
               const fileContent = getInputValue('fileContent');
               if (!fileContent.trim()) {
                 log('❌ Please enter CSV content', 'error');
                 return;
               }
               
               const blob = new Blob([fileContent], { type: 'text/csv' });
               formData.append('statement', blob, 'statement.csv');
               log('📤 Uploading CSV content...', 'info');
             } else {
               // Handle file upload
               if (!fileInput.files || fileInput.files.length === 0) {
                 log('❌ Please select a file to upload', 'error');
                 return;
               }
               
               const file = fileInput.files[0];
               formData.append('statement', file);
               log('📤 Uploading file: ' + file.name, 'info');
             }
             
             if (password && fileType === 'pdf') {
               formData.append('password', password);
             }
             
             const response = await fetch('/v1/statements/upload', {
               method: 'POST',
               headers: { 'Authorization': 'Bearer ' + authToken },
               body: formData
             });
             
             const data = await response.json();
             
             if (response.ok) {
               currentJobId = data.jobId;
               log('✅ File uploaded successfully! Job ID: ' + currentJobId, 'success');
               log('📊 Job Status: ' + data.status, 'info');
             } else {
               log('❌ Upload failed: ' + data.message, 'error');
             }
           } catch (error) {
             log('❌ Upload error: ' + error.message, 'error');
           }
         }
        
        async function checkJobStatus() {
          if (!authToken) {
            log('❌ Please login first', 'error');
            return;
          }
          
          if (!currentJobId) {
            log('❌ No job ID available. Please upload a file first', 'warning');
            return;
          }
          
          try {
            const response = await fetch('/v1/statements/jobs/' + currentJobId, {
              headers: { 'Authorization': 'Bearer ' + authToken }
            });
            
            const data = await response.json();
            
            if (response.ok) {
              log('📊 Job Status: ' + JSON.stringify(data, null, 2), 'info');
              
              if (data.status === 'COMPLETED') {
                log('🎉 Processing completed! You can now retrieve transactions', 'success');
              }
            } else {
              log('❌ Failed to get job status: ' + data.message, 'error');
            }
          } catch (error) {
            log('❌ Job status error: ' + error.message, 'error');
          }
        }
        
        async function getTransactions() {
          if (!authToken) {
            log('❌ Please login first', 'error');
            return;
          }
          
          const startDate = getInputValue('startDate');
          const endDate = getInputValue('endDate');
          const category = getInputValue('category');
          
          try {
            let url = '/v1/transactions?startDate=' + startDate + '&endDate=' + endDate;
            if (category) {
              url += '&category=' + category;
            }
            
            const response = await fetch(url, {
              headers: { 'Authorization': 'Bearer ' + authToken }
            });
            
            const data = await response.json();
            
            if (response.ok) {
              log('✅ Transactions retrieved successfully!', 'success');
              log('📊 Found ' + data.transactions.length + ' transactions', 'info');
              log('📋 Transactions: ' + JSON.stringify(data.transactions, null, 2), 'info');
            } else {
              log('❌ Failed to get transactions: ' + data.message, 'error');
            }
          } catch (error) {
            log('❌ Get transactions error: ' + error.message, 'error');
          }
        }
        
        async function getTransactionStats() {
          if (!authToken) {
            log('❌ Please login first', 'error');
            return;
          }
          
          try {
            const response = await fetch('/v1/transactions', {
              headers: { 'Authorization': 'Bearer ' + authToken }
            });
            
            const data = await response.json();
            
            if (response.ok) {
              const transactions = data.transactions || [];
              const categories = {};
              let totalDebit = 0;
              let totalCredit = 0;
              
              transactions.forEach(tx => {
                const category = tx.category || 'Uncategorized';
                categories[category] = (categories[category] || 0) + 1;
                
                if (tx.transaction_type === 'DEBIT') {
                  totalDebit += Math.abs(tx.amount);
                } else {
                  totalCredit += tx.amount;
                }
              });
              
              log('📈 Transaction Statistics:', 'info');
              log('💰 Total Debit: ₹' + totalDebit.toFixed(2), 'info');
              log('💰 Total Credit: ₹' + totalCredit.toFixed(2), 'info');
              log('📊 Categories: ' + JSON.stringify(categories, null, 2), 'info');
            } else {
              log('❌ Failed to get statistics: ' + data.message, 'error');
            }
          } catch (error) {
            log('❌ Statistics error: ' + error.message, 'error');
          }
        }
        
        function clearLogs() {
          document.getElementById('test-output').innerHTML = '';
          testResults = [];
          log('🧹 Logs cleared', 'info');
        }
        
        function exportResults() {
          const dataStr = JSON.stringify(testResults, null, 2);
          const dataBlob = new Blob([dataStr], { type: 'application/json' });
          const url = URL.createObjectURL(dataBlob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'api-test-results.json';
          link.click();
          log('📁 Results exported to api-test-results.json', 'success');
        }
        
        // Initialize
        log('🚀 Interactive API Testing Interface Ready', 'success');
        log('💡 Start by registering a user and then logging in', 'info');
      </script>
    </body>
    </html>
  `);
});

// Authentication routes
app.post('/v1/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (users.has(email)) {
      return res.status(409).json({ message: 'User already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    
    users.set(email, {
      user_id: userId,
      email,
      password_hash: hashedPassword,
      created_at: new Date()
    });
    
    res.status(201).json({
      user_id: userId,
      email,
      created_at: new Date()
    });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed' });
  }
});

app.post('/v1/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = users.get(email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { userId: user.user_id, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      access_token: token,
      user_id: user.user_id,
      email: user.email
    });
  } catch (error) {
    res.status(500).json({ message: 'Login failed' });
  }
});

// Statement upload
app.post('/v1/statements/upload', authenticateToken, upload.single('statement'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }
    
    // Validate file type
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ];

    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ message: 'Invalid file type. Only PDF, Excel, and CSV files are supported.' });
    }
    
    const jobId = uuidv4();
    const job = {
      jobId,
      status: 'QUEUED',
      created_at: new Date(),
      updated_at: new Date(),
      userId: req.user.userId,
      fileName: req.file.originalname,
      filePath: req.file.path
    };
    
    jobs.set(jobId, job);
    
    console.log(`File uploaded: ${req.file.originalname} (${req.file.size} bytes)`);
    console.log(`File saved to: ${req.file.path}`);
    
    // Process the file
    setTimeout(async () => {
      job.status = 'PROCESSING';
      job.updated_at = new Date();
      
      try {
        let extractedTransactions = [];
        
        if (req.file.mimetype === 'application/pdf') {
          const password = req.body.password || null;
          console.log('Parsing PDF file...');
          
          const result = await parsePDF(req.file.path, password);
          
          if (result.success) {
            extractedTransactions = result.transactions;
            job.message = `PDF parsed successfully. Extracted ${extractedTransactions.length} transactions from ${result.pageCount} pages.`;
            console.log(`Extracted ${extractedTransactions.length} transactions from PDF`);
          } else {
            job.message = `PDF parsing failed: ${result.error}`;
            console.error('PDF parsing failed:', result.error);
          }
        } else if (req.file.mimetype === 'text/csv') {
          // Handle CSV files
          const csvContent = await fs.readFile(req.file.path, 'utf8');
          const lines = csvContent.split('\n').filter(line => line.trim());
          
          extractedTransactions = lines.slice(1).map((line, index) => {
            const [date, description, amount, type] = line.split(',').map(field => field.trim());
            return {
              transaction_id: uuidv4(),
              account_id: uuidv4(),
              transaction_date: date || '2023-01-01',
              description_raw: description || '',
              description_clean: cleanDescription(description || ''),
              amount: parseFloat(amount) || 0,
              transaction_type: type?.toUpperCase() || 'DEBIT',
              category: categorizeTransaction(description || ''),
              is_upi: (description || '').includes('UPI'),
              created_at: new Date()
            };
          });
          
          job.message = `CSV parsed successfully. Extracted ${extractedTransactions.length} transactions.`;
        } else {
          // For Excel files, generate mock data for now
          extractedTransactions = [
            {
              transaction_id: uuidv4(),
              account_id: uuidv4(),
              transaction_date: '2023-01-01',
              description_raw: 'Excel Transaction 1',
              description_clean: 'Excel Transaction',
              amount: 1000.00,
              transaction_type: 'DEBIT',
              category: 'Other',
              is_upi: false,
              created_at: new Date()
            }
          ];
          
          job.message = 'Excel file processed (mock data generated).';
        }
        
        // Store the extracted transactions
        if (extractedTransactions.length > 0) {
          transactions.set(req.user.userId, extractedTransactions);
          console.log(`Stored ${extractedTransactions.length} transactions for user ${req.user.userId}`);
        }
        
        job.status = 'COMPLETED';
        job.updated_at = new Date();
        
      } catch (error) {
        console.error('File processing error:', error);
        job.status = 'FAILED';
        job.message = `Processing failed: ${error.message}`;
        job.updated_at = new Date();
      }
    }, 2000);
    
    res.status(202).json({
      jobId,
      status: 'QUEUED',
      message: 'File uploaded successfully. Processing started.'
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Upload failed: ' + error.message });
  }
});

// Job status
app.get('/v1/statements/jobs/:jobId', authenticateToken, (req, res) => {
  try {
    const { jobId } = req.params;
    const job = jobs.get(jobId);
    
    if (!job || job.userId !== req.user.userId) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    res.json(job);
  } catch (error) {
    res.status(500).json({ message: 'Failed to get job status' });
  }
});

// Get transactions
app.get('/v1/transactions', authenticateToken, (req, res) => {
  try {
    const userTransactions = transactions.get(req.user.userId) || [];
    
    res.json({
      transactions: userTransactions
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get transactions' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Mock API Server running on http://localhost:${PORT}`);
  console.log(`📚 Interactive testing UI: http://localhost:${PORT}/api`);
  console.log(`💡 This server simulates the Transaction Parser API without Docker dependencies`);
});

module.exports = app;

