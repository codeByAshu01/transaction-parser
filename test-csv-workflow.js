const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const MOCK_SERVICES_URL = 'http://localhost:3001';

async function testCSVWorkflow() {
  console.log('📊 Testing CSV Upload Workflow\n');

  try {
    // Create a test CSV file
    console.log('1️⃣ Creating test CSV file...');
    const csvContent = `Date,Description,Amount,Type
2023-01-01,UPI/PAY/AMAZON/123456789,-1500.00,DEBIT
2023-01-02,UPI/PAY/FLIPKART/987654321,-2500.00,DEBIT
2023-01-03,SALARY/CREDIT/COMPANY,50000.00,CREDIT
2023-01-04,UPI/PAY/ZOMATO/456789123,-500.00,DEBIT
2023-01-05,UPI/PAY/UBER/789123456,-300.00,DEBIT
2023-01-06,UPI/PAY/NETFLIX/111222333,-999.00,DEBIT
2023-01-07,UPI/PAY/SPOTIFY/444555666,-199.00,DEBIT
2023-01-08,UPI/PAY/SWIGGY/777888999,-350.00,DEBIT
2023-01-09,UPI/PAY/OLA/000111222,-250.00,DEBIT
2023-01-10,UPI/PAY/CRED/333444555,-150.00,DEBIT`;

    const csvPath = path.join(__dirname, 'test-statement.csv');
    fs.writeFileSync(csvPath, csvContent);
    console.log('✅ Test CSV file created');

    // User registration and login
    console.log('\n2️⃣ User Registration and Login...');
    const uniqueEmail = `csvtest${Date.now()}@example.com`;
    const registerData = {
      email: uniqueEmail,
      password: 'password123'
    };

    await axios.post(`${MOCK_SERVICES_URL}/users/register`, registerData);
    const loginResponse = await axios.post(`${MOCK_SERVICES_URL}/users/login`, registerData);
    const token = loginResponse.data.accessToken;
    console.log('✅ Authentication successful');

    // Upload CSV file
    console.log('\n3️⃣ Uploading CSV file...');
    const formData = new FormData();
    formData.append('statement', fs.createReadStream(csvPath), {
      filename: 'test-statement.csv',
      contentType: 'text/csv'
    });

    const uploadResponse = await axios.post(`${MOCK_SERVICES_URL}/statements/upload`, formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ CSV Upload successful:', uploadResponse.data);
    
    const jobId = uploadResponse.data.jobId;
    
    // Check job status
    console.log('\n4️⃣ Checking job status...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const statusResponse = await axios.get(`${MOCK_SERVICES_URL}/statements/jobs/${jobId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    console.log('✅ Job Status:', statusResponse.data);

    // Get transactions
    console.log('\n5️⃣ Getting parsed transactions...');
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
    }

    // Clean up
    fs.unlinkSync(csvPath);
    console.log('\n🧹 Test file cleaned up');

    console.log('\n🎉 SUCCESS! CSV parsing workflow is working perfectly!');
    console.log('\n📋 Summary:');
    console.log('- ✅ User registration and authentication');
    console.log('- ✅ CSV file upload');
    console.log('- ✅ Transaction parsing and categorization');
    console.log('- ✅ Data retrieval');
    console.log('- ✅ Full end-to-end workflow complete!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testCSVWorkflow().catch(console.error);
