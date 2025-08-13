const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const MOCK_SERVICES_URL = 'http://localhost:3001';

async function uploadRealPDF(pdfPath, password = '') {
  console.log('📄 Uploading Real PDF for Processing\n');

  try {
    // Check if file exists
    if (!fs.existsSync(pdfPath)) {
      console.log(`❌ File not found: ${pdfPath}`);
      console.log('Please provide the correct path to your PDF file');
      return;
    }

    console.log(`📁 Found PDF file: ${pdfPath}`);
    const stats = fs.statSync(pdfPath);
    console.log(`📊 File size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);

    // User registration and login
    console.log('\n1️⃣ Setting up user account...');
    const uniqueEmail = `realpdf${Date.now()}@example.com`;
    const registerData = {
      email: uniqueEmail,
      password: 'password123'
    };

    await axios.post(`${MOCK_SERVICES_URL}/users/register`, registerData);
    const loginResponse = await axios.post(`${MOCK_SERVICES_URL}/users/login`, registerData);
    const token = loginResponse.data.accessToken;
    console.log('✅ User authenticated');

    // Upload PDF file
    console.log('\n2️⃣ Uploading PDF file...');
    const formData = new FormData();
    formData.append('statement', fs.createReadStream(pdfPath), {
      filename: path.basename(pdfPath),
      contentType: 'application/pdf'
    });
    
    if (password) {
      formData.append('password', password);
      console.log('🔐 Using provided password');
    }

    const uploadResponse = await axios.post(`${MOCK_SERVICES_URL}/statements/upload`, formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ PDF Upload successful:', uploadResponse.data);
    
    const jobId = uploadResponse.data.jobId;
    
    // Monitor job status
    console.log('\n3️⃣ Monitoring processing status...');
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
      
      try {
        const statusResponse = await axios.get(`${MOCK_SERVICES_URL}/statements/jobs/${jobId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const status = statusResponse.data;
        console.log(`   Status: ${status.status} - ${status.message}`);
        
        if (status.status === 'COMPLETED') {
          console.log('✅ Processing completed!');
          break;
        } else if (status.status === 'FAILED') {
          console.log('❌ Processing failed');
          break;
        }
        
        attempts++;
      } catch (error) {
        console.log('❌ Error checking status:', error.response?.data || error.message);
        break;
      }
    }

    // Get parsed transactions
    console.log('\n4️⃣ Retrieving parsed transactions...');
    try {
      const transactionsResponse = await axios.get(`${MOCK_SERVICES_URL}/transactions`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      console.log('✅ Transactions retrieved successfully!');
      console.log(`📊 Found ${transactionsResponse.data.transactions.length} transactions`);
      
      if (transactionsResponse.data.transactions.length > 0) {
        console.log('\n📋 Parsed Transactions:');
        transactionsResponse.data.transactions.forEach((txn, index) => {
          console.log(`   ${index + 1}. ${txn.transaction_date} | ${txn.description_clean} | ${txn.amount} | ${txn.category}`);
        });
        
        // Summary
        const totalDebit = transactionsResponse.data.transactions
          .filter(t => t.transaction_type === 'DEBIT')
          .reduce((sum, t) => sum + Math.abs(t.amount), 0);
        
        const totalCredit = transactionsResponse.data.transactions
          .filter(t => t.transaction_type === 'CREDIT')
          .reduce((sum, t) => sum + t.amount, 0);
        
        console.log('\n💰 Summary:');
        console.log(`   Total Debits: ₹${totalDebit.toFixed(2)}`);
        console.log(`   Total Credits: ₹${totalCredit.toFixed(2)}`);
        console.log(`   Net: ₹${(totalCredit - totalDebit).toFixed(2)}`);
      } else {
        console.log('⚠️  No transactions were parsed from the PDF');
        console.log('This might be due to:');
        console.log('- PDF format not recognized');
        console.log('- PDF is password protected');
        console.log('- PDF content structure is different');
      }
    } catch (error) {
      console.log('❌ Error retrieving transactions:', error.response?.data || error.message);
    }

    console.log('\n🎉 PDF processing complete!');
    console.log('\n📝 Next Steps:');
    console.log('1. Check the parsed transactions above');
    console.log('2. If parsing failed, try with a different PDF format');
    console.log('3. The system is ready for more PDF uploads');

  } catch (error) {
    console.error('❌ Upload failed:', error.response?.data || error.message);
  }
}

// Usage instructions
console.log('📄 Real PDF Upload Script');
console.log('========================');
console.log('');
console.log('To use this script:');
console.log('1. Place your PDF file in the project directory');
console.log('2. Run: node upload-real-pdf.js "your-file.pdf" [password]');
console.log('');
console.log('Example:');
console.log('   node upload-real-pdf.js "bank-statement.pdf"');
console.log('   node upload-real-pdf.js "encrypted-statement.pdf" "mypassword"');
console.log('');

// Check if file path is provided
const pdfPath = process.argv[2];
const password = process.argv[3] || '';

if (pdfPath) {
  uploadRealPDF(pdfPath, password);
} else {
  console.log('❌ Please provide the PDF file path as an argument');
  console.log('Example: node upload-real-pdf.js "your-file.pdf"');
}
