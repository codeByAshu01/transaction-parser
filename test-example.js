const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

// Configuration
const API_BASE_URL = 'http://localhost:3000/v1';

// Test data
const testUser = {
  email: 'test@example.com',
  password: 'password123'
};

async function testTransactionParser() {
  try {
    console.log('🚀 Starting Transaction Parser API Test\n');

    // Step 1: Register a new user
    console.log('1. Registering new user...');
    const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, testUser);
    console.log('✅ User registered successfully\n');

    // Step 2: Login to get access token
    console.log('2. Logging in...');
    const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, testUser);
    const accessToken = loginResponse.data.accessToken;
    console.log('✅ Login successful\n');

    // Step 3: Upload a sample statement
    console.log('3. Uploading sample statement...');
    
    // Create a sample CSV file for testing
    const sampleCSV = `Date,Description,Amount,Type
2024-01-15,UPI/PAY/AMAZON/123456,1500.00,DEBIT
2024-01-16,ATM WITHDRAWAL,500.00,DEBIT
2024-01-17,SALARY CREDIT,50000.00,CREDIT
2024-01-18,UPI/PAY/SWIGGY/789012,250.00,DEBIT
2024-01-19,IOCL FUEL STATION,1200.00,DEBIT`;

    fs.writeFileSync('sample-statement.csv', sampleCSV);

    const formData = new FormData();
    formData.append('statement', fs.createReadStream('sample-statement.csv'));

    const uploadResponse = await axios.post(`${API_BASE_URL}/statements/upload`, formData, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        ...formData.getHeaders()
      }
    });

    const jobId = uploadResponse.data.jobId;
    console.log(`✅ Statement uploaded successfully. Job ID: ${jobId}\n`);

    // Step 4: Check job status
    console.log('4. Checking job status...');
    let jobStatus = 'QUEUED';
    let attempts = 0;
    const maxAttempts = 10;

    while (jobStatus !== 'COMPLETED' && jobStatus !== 'FAILED' && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
      
      const statusResponse = await axios.get(`${API_BASE_URL}/statements/jobs/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      jobStatus = statusResponse.data.status;
      console.log(`   Job status: ${jobStatus}`);
      attempts++;
    }

    if (jobStatus === 'COMPLETED') {
      console.log('✅ Job completed successfully\n');
    } else {
      console.log('❌ Job failed or timed out\n');
      return;
    }

    // Step 5: Retrieve transactions
    console.log('5. Retrieving parsed transactions...');
    const transactionsResponse = await axios.get(`${API_BASE_URL}/transactions`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });

    const transactions = transactionsResponse.data.transactions;
    console.log(`✅ Retrieved ${transactions.length} transactions:\n`);

    transactions.forEach((transaction, index) => {
      console.log(`   Transaction ${index + 1}:`);
      console.log(`     Date: ${transaction.transaction_date}`);
      console.log(`     Description: ${transaction.description_clean || transaction.description_raw}`);
      console.log(`     Amount: ${transaction.amount}`);
      console.log(`     Type: ${transaction.transaction_type}`);
      console.log(`     Category: ${transaction.category}`);
      console.log(`     UPI: ${transaction.is_upi ? 'Yes' : 'No'}`);
      console.log('');
    });

    // Step 6: Get user profile
    console.log('6. Getting user profile...');
    const profileResponse = await axios.get(`${API_BASE_URL}/users/profile`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });

    console.log('✅ User profile retrieved:');
    console.log(`   Email: ${profileResponse.data.email}`);
    console.log(`   User ID: ${profileResponse.data.user_id}`);
    console.log(`   Created: ${profileResponse.data.created_at}\n`);

    console.log('🎉 All tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  } finally {
    // Clean up
    if (fs.existsSync('sample-statement.csv')) {
      fs.unlinkSync('sample-statement.csv');
    }
  }
}

// Run the test
testTransactionParser();
