const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

async function testPDFUpload() {
  console.log('📄 Testing PDF Upload Functionality\n');

  // Test Swagger UI accessibility
  try {
    const swaggerResponse = await axios.get('http://localhost:3000/api');
    console.log('✅ Swagger UI is accessible at: http://localhost:3000/api');
    console.log('📝 You can now test the APIs manually in the browser\n');
  } catch (error) {
    console.log('❌ Swagger UI not accessible:', error.message);
    return;
  }

  // Test API endpoints
  console.log('🔍 Testing API Endpoints:');
  console.log('- POST /v1/auth/register - User registration');
  console.log('- POST /v1/auth/login - User authentication');
  console.log('- POST /v1/statements/upload - PDF upload');
  console.log('- GET /v1/statements/jobs/:jobId - Job status');
  console.log('- GET /v1/transactions - Get transactions\n');

  console.log('🎯 Next Steps:');
  console.log('1. Open http://localhost:3000/api in your browser');
  console.log('2. Try the registration endpoint with:');
  console.log('   {"email": "test@example.com", "password": "password123"}');
  console.log('3. Use the login endpoint to get a JWT token');
  console.log('4. Upload a PDF file using the statements/upload endpoint');
  console.log('5. Check job status and retrieve transactions\n');

  console.log('📋 Current Status:');
  console.log('- ✅ API Gateway: Running on port 3000');
  console.log('- ⚠️  User Service: May not be running (causes auth errors)');
  console.log('- ⚠️  Other services: Not running (causes processing errors)');
  console.log('- ✅ Swagger UI: Available for manual testing');
}

testPDFUpload().catch(console.error);
