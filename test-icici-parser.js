const fs = require('fs-extra');
const FormData = require('form-data');
const path = require('path');

const MOCK_SERVICES_URL = 'http://localhost:3001';

async function testICICIParser() {
    console.log('🧪 Testing ICICI Bank Parser\n');
    
    // Step 1: Register a user
    console.log('1️⃣ Registering user...');
    const testEmail = `test_icici_${Date.now()}@example.com`;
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
    console.log('✅ Login successful');
    
    // Step 3: Find the latest ICICI PDF
    console.log('\n3️⃣ Finding ICICI PDF file...');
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
    
    // Step 4: Upload with ICICI bank selection
    console.log('\n4️⃣ Uploading ICICI PDF...');
    const formData = new FormData();
    formData.append('statement', fs.createReadStream(pdfPath));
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
        
        if (!uploadResponse.ok) {
            const errorText = await uploadResponse.text();
            console.log('❌ Upload failed:', errorText);
            return;
        }
        
        const uploadData = await uploadResponse.json();
        const jobId = uploadData.jobId;
        console.log(`✅ Upload successful, Job ID: ${jobId}`);
        
        // Step 5: Wait for processing
        console.log('\n5️⃣ Waiting for processing...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        // Step 6: Check job status
        console.log('\n6️⃣ Checking job status...');
        const statusResponse = await fetch(`${MOCK_SERVICES_URL}/statements/jobs/${jobId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (statusResponse.ok) {
            const statusData = await statusResponse.json();
            console.log(`📊 Job Status: ${statusData.status}`);
            console.log(`📝 Message: ${statusData.message}`);
        }
        
        // Step 7: Get transactions
        console.log('\n7️⃣ Retrieving transactions...');
        const transactionsResponse = await fetch(`${MOCK_SERVICES_URL}/transactions?limit=50&offset=0`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (transactionsResponse.ok) {
            const transactionsData = await transactionsResponse.json();
            console.log(`💰 Found ${transactionsData.transactions.length} transactions`);
            
            if (transactionsData.transactions.length > 0) {
                console.log('\n📋 Sample transactions:');
                transactionsData.transactions.slice(0, 10).forEach((txn, index) => {
                    console.log(`${index + 1}. ${txn.transaction_date} | ${txn.description_clean} | ${txn.transaction_type} | ₹${txn.amount}`);
                });
                
                // Check transaction types
                const credits = transactionsData.transactions.filter(t => t.transaction_type === 'CREDIT').length;
                const debits = transactionsData.transactions.filter(t => t.transaction_type === 'DEBIT').length;
                const upiTransactions = transactionsData.transactions.filter(t => t.is_upi).length;
                
                console.log('\n📊 Transaction Summary:');
                console.log(`   - Total: ${transactionsData.transactions.length}`);
                console.log(`   - Credits: ${credits}`);
                console.log(`   - Debits: ${debits}`);
                console.log(`   - UPI: ${upiTransactions}`);
                
                // Check for realistic amounts
                const amounts = transactionsData.transactions.map(t => t.amount);
                const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
                const maxAmount = Math.max(...amounts);
                const minAmount = Math.min(...amounts);
                
                console.log('\n💰 Amount Analysis:');
                console.log(`   - Average: ₹${avgAmount.toFixed(2)}`);
                console.log(`   - Maximum: ₹${maxAmount.toFixed(2)}`);
                console.log(`   - Minimum: ₹${minAmount.toFixed(2)}`);
                
            } else {
                console.log('❌ No transactions found');
            }
        } else {
            console.log('❌ Failed to retrieve transactions');
        }
        
        // Step 8: Get statistics
        console.log('\n8️⃣ Getting transaction statistics...');
        const statsResponse = await fetch(`${MOCK_SERVICES_URL}/transactions/stats`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (statsResponse.ok) {
            const statsData = await statsResponse.json();
            console.log('📊 Statistics:', statsData);
        }
        
        console.log('\n🎉 ICICI Parser Test Completed!');
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

// Run the test
testICICIParser().catch(console.error);
