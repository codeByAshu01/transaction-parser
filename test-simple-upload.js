const fs = require('fs-extra');
const FormData = require('form-data');

const MOCK_SERVICES_URL = 'http://localhost:3001';

async function testSimpleUpload() {
    console.log('🧪 Simple Upload Test\n');
    
    // Step 1: Register a user
    console.log('1️⃣ Registering user...');
    const testEmail = `test_${Date.now()}@example.com`;
    const testPassword = 'testpassword123';
    
    const registerResponse = await fetch(`${MOCK_SERVICES_URL}/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: testPassword })
    });
    
    if (!registerResponse.ok) {
        console.log('❌ Registration failed');
        return;
    }
    console.log('✅ Registration successful');
    
    // Step 2: Login
    console.log('\n2️⃣ Logging in...');
    const loginResponse = await fetch(`${MOCK_SERVICES_URL}/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: testPassword })
    });
    
    if (!loginResponse.ok) {
        console.log('❌ Login failed');
        return;
    }
    
    const loginData = await loginResponse.json();
    const token = loginData.accessToken;
    console.log('✅ Login successful, token:', token.substring(0, 20) + '...');
    
    // Step 3: Create a simple test CSV file
    console.log('\n3️⃣ Creating test CSV file...');
    const testFilePath = `test-file-${Date.now()}.csv`;
    const csvContent = `Date,Description,Debit,Credit,Balance
01-01-2024,UPI/PAY/AMAZON/123456,1500.00,,50000.00
02-01-2024,SALARY/CREDIT/COMPANY,,50000.00,100000.00
03-01-2024,UPI/PAY/ZOMATO/456789,500.00,,99500.00`;
    await fs.writeFile(testFilePath, csvContent);
    console.log('✅ Test CSV file created:', testFilePath);
    
    // Step 4: Upload with transaction type and bank
    console.log('\n4️⃣ Uploading file...');
    const formData = new FormData();
    formData.append('statement', fs.createReadStream(testFilePath));
    formData.append('transactionType', 'bank');
    formData.append('bankName', 'icici');
    
    try {
        const uploadResponse = await fetch(`${MOCK_SERVICES_URL}/statements/upload`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${token}`,
                ...formData.getHeaders()
            },
            body: formData
        });
        
        console.log('Response status:', uploadResponse.status);
        console.log('Response headers:', Object.fromEntries(uploadResponse.headers.entries()));
        
        if (uploadResponse.ok) {
            const uploadData = await uploadResponse.json();
            console.log('✅ Upload successful:', uploadData);
        } else {
            const errorData = await uploadResponse.text();
            console.log('❌ Upload failed:', errorData);
        }
    } catch (error) {
        console.log('❌ Upload error:', error.message);
    }
    
    // Cleanup
    await fs.remove(testFilePath);
    console.log('\n🧹 Cleaned up test file');
}

testSimpleUpload().catch(console.error);
