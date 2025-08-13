const fs = require('fs-extra');
const pdfParse = require('pdf-parse');
const path = require('path');

// Copy the ICICI parser function from mock-services-server.js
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
        transaction_id: `txn_${Date.now()}_${Math.random()}`,
        account_id: `acc_${Date.now()}`,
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
        currentTransaction.description_clean = particulars.trim();
        currentTransaction.is_upi = mode.toLowerCase().includes('upi') || particulars.toLowerCase().includes('upi');
        currentTransaction.category = 'General';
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
        currentTransaction.description_clean = particulars.trim();
        currentTransaction.is_upi = mode.toLowerCase().includes('upi') || particulars.toLowerCase().includes('upi');
        currentTransaction.category = 'General';
      } else if (!currentTransaction.description_raw) {
        // Just add to description
        currentTransaction.description_raw += ' ' + line.trim();
        currentTransaction.description_clean = currentTransaction.description_raw.trim();
        currentTransaction.is_upi = line.toLowerCase().includes('upi');
        currentTransaction.category = 'General';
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

async function testICICIParserDirect() {
    console.log('🧪 Direct Testing of ICICI Bank Parser\n');
    
    // Find the latest ICICI PDF
    console.log('📁 Finding ICICI PDF file...');
    const uploadsDir = './uploads';
    const files = await fs.readdir(uploadsDir);
    const pdfFiles = files.filter(file => file.endsWith('.pdf') && file.includes('Bank Statement'));
    
    if (pdfFiles.length === 0) {
        console.log('❌ No ICICI PDF files found');
        return;
    }
    
    const latestPDF = pdfFiles[pdfFiles.length - 1];
    const pdfPath = path.join(uploadsDir, latestPDF);
    console.log(`✅ Found PDF: ${latestPDF}`);
    
    try {
        // Read and parse the PDF
        console.log('\n📄 Reading PDF...');
        const dataBuffer = await fs.readFile(pdfPath);
        const data = await pdfParse(dataBuffer);
        
        console.log(`📊 PDF Info:`);
        console.log(`   - Pages: ${data.numpages}`);
        console.log(`   - Characters: ${data.text.length}`);
        
        // Split into lines
        const lines = data.text.split('\n').filter(line => line.trim());
        console.log(`📝 Total lines: ${lines.length}`);
        
        // Test the ICICI parser
        console.log('\n🔧 Testing ICICI Parser...');
        const transactions = extractICICITransactions(lines);
        
        if (transactions.length > 0) {
            console.log('\n📋 Extracted Transactions:');
            transactions.slice(0, 20).forEach((txn, index) => {
                console.log(`${index + 1}. ${txn.transaction_date} | ${txn.description_clean} | ${txn.transaction_type} | ₹${txn.amount}`);
            });
            
            // Analysis
            const credits = transactions.filter(t => t.transaction_type === 'CREDIT').length;
            const debits = transactions.filter(t => t.transaction_type === 'DEBIT').length;
            const upiTransactions = transactions.filter(t => t.is_upi).length;
            
            console.log('\n📊 Transaction Summary:');
            console.log(`   - Total: ${transactions.length}`);
            console.log(`   - Credits: ${credits}`);
            console.log(`   - Debits: ${debits}`);
            console.log(`   - UPI: ${upiTransactions}`);
            
            // Amount analysis
            const amounts = transactions.map(t => t.amount);
            const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
            const maxAmount = Math.max(...amounts);
            const minAmount = Math.min(...amounts);
            
            console.log('\n💰 Amount Analysis:');
            console.log(`   - Average: ₹${avgAmount.toFixed(2)}`);
            console.log(`   - Maximum: ₹${maxAmount.toFixed(2)}`);
            console.log(`   - Minimum: ₹${minAmount.toFixed(2)}`);
            
            // Show some sample transaction details
            console.log('\n🔍 Sample Transaction Details:');
            transactions.slice(0, 5).forEach((txn, index) => {
                console.log(`\nTransaction ${index + 1}:`);
                console.log(`   Date: ${txn.transaction_date}`);
                console.log(`   Description: ${txn.description_raw}`);
                console.log(`   Clean: ${txn.description_clean}`);
                console.log(`   Amount: ₹${txn.amount}`);
                console.log(`   Type: ${txn.transaction_type}`);
                console.log(`   UPI: ${txn.is_upi}`);
                console.log(`   Category: ${txn.category}`);
            });
            
        } else {
            console.log('❌ No transactions extracted');
            
            // Debug: Show some lines around the transaction table
            console.log('\n🔍 Debug: Looking for transaction table...');
            for (let i = 0; i < lines.length; i++) {
                if (lines[i].includes('DATEMODE**PARTICULARSDEPOSITSWITHDRAWALSBALANCE')) {
                    console.log(`\n📋 Found transaction table header at line ${i + 1}:`);
                    console.log(`   ${lines[i]}`);
                    
                    // Show next 20 lines
                    console.log('\n📋 Next 20 lines:');
                    for (let j = i + 1; j < Math.min(i + 21, lines.length); j++) {
                        console.log(`${j + 1}: ${lines[j]}`);
                    }
                    break;
                }
            }
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// Run the test
testICICIParserDirect().catch(console.error);
