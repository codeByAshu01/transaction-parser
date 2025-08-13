const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_BASE_URL = 'http://localhost:3000/v1';

// Test data
const testUser = {
  email: 'test@example.com',
  password: 'password123'
};

async function testAPI() {
  console.log('🧪 Testing Transaction Parser API Locally\n');

  try {
    // Test 1: User Registration
    console.log('1. Testing User Registration...');
    try {
      const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, testUser);
      console.log('✅ Registration successful:', registerResponse.data);
    } catch (error) {
      if (error.response?.status === 409) {
        console.log('ℹ️  User already exists, continuing...');
      } else {
        console.log('❌ Registration failed:', error.response?.data || error.message);
      }
    }

    // Test 2: User Login
    console.log('\n2. Testing User Login...');
    try {
      const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, testUser);
      console.log('✅ Login successful');
      const token = loginResponse.data.access_token;
      
      // Test 3: Upload Sample Statement
      console.log('\n3. Testing Statement Upload...');
      await testStatementUpload(token);
      
      // Test 4: Get Transactions
      console.log('\n4. Testing Get Transactions...');
      await testGetTransactions(token);
      
    } catch (error) {
      console.log('❌ Login failed:', error.response?.data || error.message);
    }

  } catch (error) {
    console.log('❌ API test failed:', error.message);
  }
}

async function testStatementUpload(token) {
  try {
    // Create a sample CSV file for testing
    const sampleCSV = `Date,Description,Amount,Type
2023-01-01,UPI/PAY/AMAZON/123456789,-1500.00,DEBIT
2023-01-02,UPI/PAY/FLIPKART/987654321,-2500.00,DEBIT
2023-01-03,SALARY CREDIT,50000.00,CREDIT`;

    const formData = new FormData();
    formData.append('statement', Buffer.from(sampleCSV), {
      filename: 'sample-statement.csv',
      contentType: 'text/csv'
    });
    formData.append('password', '');

    const response = await axios.post(`${API_BASE_URL}/statements/upload`, formData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        ...formData.getHeaders()
      }
    });

    console.log('✅ Statement upload successful:', response.data);
    return response.data.jobId;
  } catch (error) {
    console.log('❌ Statement upload failed:', error.response?.data || error.message);
  }
}

async function testGetTransactions(token) {
  try {
    const response = await axios.get(`${API_BASE_URL}/transactions`, {
      headers: {
        'Authorization': `Bearer ${token}`
      },
      params: {
        startDate: '2023-01-01',
        endDate: '2023-01-31'
      }
    });

    console.log('✅ Get transactions successful');
    console.log('📊 Transactions found:', response.data.transactions?.length || 0);
  } catch (error) {
    console.log('❌ Get transactions failed:', error.response?.data || error.message);
  }
}

// Check if API is running
async function checkAPIHealth() {
  try {
    await axios.get('http://localhost:3000/api');
    console.log('✅ API is running and accessible');
    return true;
  } catch (error) {
    console.log('❌ API is not accessible. Please make sure the API Gateway is running on port 3000');
    console.log('💡 To start the API Gateway, run: cd services/api-gateway && npm run start:dev');
    return false;
  }
}

// Main execution
async function main() {
  console.log('🔍 Checking API availability...');
  const isHealthy = await checkAPIHealth();
  
  if (isHealthy) {
    await testAPI();
  }
}

main().catch(console.error);
