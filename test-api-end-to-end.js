const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_BASE_URL = 'http://localhost:3000/v1';

async function testAPIEndToEnd() {
  console.log('🧪 Testing Transaction Parser API End-to-End\n');

  try {
    // Test 1: Health Check
    console.log('1️⃣ Testing API Health...');
    try {
      const healthResponse = await axios.get(`${API_BASE_URL}/health`);
      console.log('✅ API is healthy:', healthResponse.data);
    } catch (error) {
      console.log('⚠️  Health endpoint not available, continuing...');
    }

    // Test 2: User Registration
    console.log('\n2️⃣ Testing User Registration...');
    const registerData = {
      email: 'test@example.com',
      password: 'password123'
    };

    try {
      const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, registerData);
      console.log('✅ Registration successful:', registerResponse.data);
    } catch (error) {
      console.log('❌ Registration failed:', error.response?.data || error.message);
      console.log('⚠️  This is expected if User Service is not running');
    }

    // Test 3: User Login
    console.log('\n3️⃣ Testing User Login...');
    try {
      const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, registerData);
      console.log('✅ Login successful:', loginResponse.data);
      
      const token = loginResponse.data.accessToken;
      console.log('🔑 JWT Token received:', token ? 'Yes' : 'No');

      // Test 4: PDF Upload (if we have a token)
      if (token) {
        console.log('\n4️⃣ Testing PDF Upload...');
        
        // Create a simple test PDF content
        const testPdfPath = path.join(__dirname, 'test-statement.pdf');
        
        // Create a simple text file as PDF for testing
        const pdfContent = `
Statement Summary
================

Date: 2023-01-01
Account: 1234567890

Transactions:
- 2023-01-01 | UPI/PAY/AMAZON/123456789 | -1500.00 | DEBIT
- 2023-01-02 | UPI/PAY/FLIPKART/987654321 | -2500.00 | DEBIT
- 2023-01-03 | SALARY/CREDIT/COMPANY | 50000.00 | CREDIT
- 2023-01-04 | UPI/PAY/ZOMATO/456789123 | -500.00 | DEBIT
- 2023-01-05 | UPI/PAY/UBER/789123456 | -300.00 | DEBIT
        `;
        
        fs.writeFileSync(testPdfPath, pdfContent);
        
        const formData = new FormData();
        formData.append('statement', fs.createReadStream(testPdfPath), {
          filename: 'test-statement.pdf',
          contentType: 'application/pdf'
        });
        formData.append('password', '');

        const uploadResponse = await axios.post(`${API_BASE_URL}/statements/upload`, formData, {
          headers: {
            ...formData.getHeaders(),
            'Authorization': `Bearer ${token}`
          }
        });
        
        console.log('✅ PDF Upload successful:', uploadResponse.data);
        
        const jobId = uploadResponse.data.jobId;
        
        // Test 5: Check Job Status
        console.log('\n5️⃣ Testing Job Status Check...');
        await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
        
        try {
          const statusResponse = await axios.get(`${API_BASE_URL}/statements/jobs/${jobId}`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          console.log('✅ Job Status:', statusResponse.data);
        } catch (error) {
          console.log('❌ Job Status check failed:', error.response?.data || error.message);
        }

        // Test 6: Get Transactions
        console.log('\n6️⃣ Testing Get Transactions...');
        try {
          const transactionsResponse = await axios.get(`${API_BASE_URL}/transactions`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          console.log('✅ Transactions retrieved:', transactionsResponse.data);
        } catch (error) {
          console.log('❌ Get Transactions failed:', error.response?.data || error.message);
        }

        // Clean up
        fs.unlinkSync(testPdfPath);
      }
    } catch (error) {
      console.log('❌ Login failed:', error.response?.data || error.message);
      console.log('⚠️  This is expected if User Service is not running');
    }

    // Test 7: Swagger UI
    console.log('\n7️⃣ Testing Swagger UI...');
    try {
      const swaggerResponse = await axios.get('http://localhost:3000/api');
      if (swaggerResponse.data.includes('Swagger UI')) {
        console.log('✅ Swagger UI is accessible at: http://localhost:3000/api');
      } else {
        console.log('❌ Swagger UI not found');
      }
    } catch (error) {
      console.log('❌ Swagger UI test failed:', error.message);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }

  console.log('\n🎯 Test Summary:');
  console.log('- API Gateway: Running on http://localhost:3000');
  console.log('- Swagger UI: http://localhost:3000/api');
  console.log('- Note: Some services may not be running (User Service, etc.)');
  console.log('- This is a partial test of the API Gateway functionality');
}

// Run the test
testAPIEndToEnd().catch(console.error);
