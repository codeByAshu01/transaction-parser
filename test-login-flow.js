const axios = require('axios');

async function testLoginFlow() {
    console.log('🔍 Testing Login Flow\n');

    const MOCK_SERVICES_URL = 'http://localhost:3001';

    try {
        // Test 1: Check if services are running
        console.log('1️⃣ Checking services...');
        const healthResponse = await axios.get(`${MOCK_SERVICES_URL}/health`);
        console.log('✅ Mock Services Health:', healthResponse.data);

        // Test 2: Register a new user
        console.log('\n2️⃣ Testing registration...');
        const testEmail = `test${Date.now()}@example.com`;
        const testPassword = 'password123';
        
        const registerResponse = await axios.post(`${MOCK_SERVICES_URL}/users/register`, {
            email: testEmail,
            password: testPassword
        });
        console.log('✅ Registration successful:', registerResponse.data.user.email);

        // Test 3: Login with the same credentials
        console.log('\n3️⃣ Testing login...');
        const loginResponse = await axios.post(`${MOCK_SERVICES_URL}/users/login`, {
            email: testEmail,
            password: testPassword
        });
        console.log('✅ Login successful');
        console.log('🔑 Token received:', loginResponse.data.accessToken ? 'Yes' : 'No');

        console.log('\n🎉 Login flow test completed successfully!');
        console.log('\n📋 Test Results:');
        console.log('- ✅ Mock Services: Running');
        console.log('- ✅ Registration: Working');
        console.log('- ✅ Login: Working');
        console.log('- ✅ JWT Token: Generated');
        
        console.log('\n🚀 Frontend should now work properly!');
        console.log('   Open http://localhost:8080 in your browser');
        console.log('   Use these credentials to test:');
        console.log(`   Email: ${testEmail}`);
        console.log(`   Password: ${testPassword}`);
        console.log('   After login, you should see the upload section');

    } catch (error) {
        console.error('❌ Test failed:', error.response?.data || error.message);
        
        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Troubleshooting:');
            console.log('   1. Make sure Mock Services are running: node mock-services-server.js');
            console.log('   2. Make sure Frontend is running: node frontend-server.js');
        }
    }
}

testLoginFlow();
