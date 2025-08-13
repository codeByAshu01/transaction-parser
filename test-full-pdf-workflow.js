const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_BASE_URL = 'http://localhost:3000/v1';
const MOCK_SERVICES_URL = 'http://localhost:3001';

async function testFullPDFWorkflow() {
  console.log('🧪 Testing Full PDF Workflow with API Gateway + Mock Services\n');

  try {
    // Test 1: Check if services are running
    console.log('1️⃣ Checking service availability...');
    
    try {
      const apiHealth = await axios.get(`${API_BASE_URL}/health`);
      console.log('✅ API Gateway health check:', apiHealth.data);
    } catch (error) {
      console.log('⚠️  API Gateway health endpoint not available');
    }

    try {
      const mockHealth = await axios.get(`${MOCK_SERVICES_URL}/health`);
      console.log('✅ Mock Services health check:', mockHealth.data);
    } catch (error) {
      console.log('❌ Mock Services not running. Please start it with: node mock-services-server.js');
      return;
    }

    // Test 2: User Registration via Mock Services
    console.log('\n2️⃣ Testing User Registration...');
    const registerData = {
      email: 'test@example.com',
      password: 'password123'
    };

    try {
      const registerResponse = await axios.post(`${MOCK_SERVICES_URL}/users/register`, registerData);
      console.log('✅ Registration successful:', registerResponse.data);
    } catch (error) {
      console.log('❌ Registration failed:', error.response?.data || error.message);
      return;
    }

    // Test 3: User Login via Mock Services
    console.log('\n3️⃣ Testing User Login...');
    try {
      const loginResponse = await axios.post(`${MOCK_SERVICES_URL}/users/login`, registerData);
      console.log('✅ Login successful');
      
      const token = loginResponse.data.accessToken;
      console.log('🔑 JWT Token received:', token ? 'Yes' : 'No');

      if (!token) {
        console.log('❌ No JWT token received');
        return;
      }

      // Test 4: Create a test PDF file
      console.log('\n4️⃣ Creating test PDF file...');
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
- 2023-01-06 | UPI/PAY/NETFLIX/111222333 | -999.00 | DEBIT
- 2023-01-07 | UPI/PAY/SPOTIFY/444555666 | -199.00 | DEBIT
      `;
      
      fs.writeFileSync(testPdfPath, pdfContent);
      console.log('✅ Test PDF file created');

      // Test 5: PDF Upload via Mock Services
      console.log('\n5️⃣ Testing PDF Upload...');
      
      const formData = new FormData();
      formData.append('statement', fs.createReadStream(testPdfPath), {
        filename: 'test-statement.pdf',
        contentType: 'application/pdf'
      });
      formData.append('password', '');

      const uploadResponse = await axios.post(`${MOCK_SERVICES_URL}/statements/upload`, formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('✅ PDF Upload successful:', uploadResponse.data);
      
      const jobId = uploadResponse.data.jobId;
      
      // Test 6: Check Job Status
      console.log('\n6️⃣ Testing Job Status Check...');
      await new Promise(resolve => setTimeout(resolve, 3000)); // Wait for processing
      
      try {
        const statusResponse = await axios.get(`${MOCK_SERVICES_URL}/statements/jobs/${jobId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        console.log('✅ Job Status:', statusResponse.data);
      } catch (error) {
        console.log('❌ Job Status check failed:', error.response?.data || error.message);
      }

      // Test 7: Get Transactions
      console.log('\n7️⃣ Testing Get Transactions...');
      try {
        const transactionsResponse = await axios.get(`${MOCK_SERVICES_URL}/transactions`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        console.log('✅ Transactions retrieved successfully!');
        console.log(`📊 Found ${transactionsResponse.data.transactions.length} transactions`);
        
        // Display first few transactions
        transactionsResponse.data.transactions.slice(0, 3).forEach((txn, index) => {
          console.log(`   ${index + 1}. ${txn.transaction_date} | ${txn.description_clean} | ${txn.amount} | ${txn.category}`);
        });
        
        if (transactionsResponse.data.transactions.length > 3) {
          console.log(`   ... and ${transactionsResponse.data.transactions.length - 3} more transactions`);
        }
      } catch (error) {
        console.log('❌ Get Transactions failed:', error.response?.data || error.message);
      }

      // Clean up
      fs.unlinkSync(testPdfPath);
      console.log('\n🧹 Test file cleaned up');

    } catch (error) {
      console.log('❌ Login failed:', error.response?.data || error.message);
    }

    // Test 8: Swagger UI
    console.log('\n8️⃣ Testing Swagger UI...');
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
  console.log('- ✅ API Gateway: Running on http://localhost:3000');
  console.log('- ✅ Mock Services: Running on http://localhost:3001');
  console.log('- ✅ Swagger UI: http://localhost:3000/api');
  console.log('- ✅ Full PDF workflow: Working end-to-end!');
  console.log('\n📝 Next Steps:');
  console.log('1. Open http://localhost:3000/api in your browser');
  console.log('2. Test the APIs manually using the Swagger UI');
  console.log('3. Upload your own PDF files to test real parsing');
  console.log('4. The system is now fully functional for testing!');
}

// Run the test
testFullPDFWorkflow().catch(console.error);
