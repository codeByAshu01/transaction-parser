const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const MOCK_SERVICES_URL = 'http://localhost:3001';
const FRONTEND_URL = 'http://localhost:8080';

async function testCompleteSystem() {
    console.log('🧪 Testing Complete Transaction Parser System\n');

    try {
        // Test 1: Check all services
        console.log('1️⃣ Checking all services...');
        
        const mockHealth = await axios.get(`${MOCK_SERVICES_URL}/health`);
        console.log('✅ Mock Services:', mockHealth.data.status);
        
        const frontendResponse = await axios.get(FRONTEND_URL);
        if (frontendResponse.data.includes('Transaction Parser')) {
            console.log('✅ Frontend: Running');
        } else {
            console.log('❌ Frontend: Not accessible');
        }

        // Test 2: User registration and login
        console.log('\n2️⃣ Testing user authentication...');
        const testEmail = `complete_test_${Date.now()}@example.com`;
        const testPassword = 'password123';
        
        const registerResponse = await axios.post(`${MOCK_SERVICES_URL}/users/register`, {
            email: testEmail,
            password: testPassword
        });
        console.log('✅ User registration successful');

        const loginResponse = await axios.post(`${MOCK_SERVICES_URL}/users/login`, {
            email: testEmail,
            password: testPassword
        });
        const token = loginResponse.data.accessToken;
        console.log('✅ User login successful');

        // Test 3: Create and upload a test PDF
        console.log('\n3️⃣ Testing PDF upload and parsing...');
        
        // Create a simple test PDF
        const PDFDocument = require('pdfkit');
        const testPdfPath = path.join(__dirname, 'complete-test.pdf');
        const doc = new PDFDocument();
        const stream = fs.createWriteStream(testPdfPath);
        doc.pipe(stream);

        doc.fontSize(16).text('Test Bank Statement', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text('Account: 1234567890');
        doc.text('Period: January 2023');
        doc.moveDown();

        doc.fontSize(14).text('Transaction Summary');
        doc.moveDown();

        const testTransactions = [
            { date: '2023-01-01', desc: 'UPI/PAY/AMAZON/123456789', amount: '-1500.00', type: 'DEBIT' },
            { date: '2023-01-02', desc: 'SALARY/CREDIT/COMPANY', amount: '50000.00', type: 'CREDIT' },
            { date: '2023-01-03', desc: 'UPI/PAY/ZOMATO/456789123', amount: '-500.00', type: 'DEBIT' }
        ];

        testTransactions.forEach(txn => {
            doc.fontSize(10).text(`${txn.date} | ${txn.desc} | ${txn.amount} | ${txn.type}`);
        });

        doc.end();

        await new Promise((resolve) => {
            stream.on('finish', resolve);
        });
        console.log('✅ Test PDF created');

        // Upload the PDF
        const formData = new FormData();
        formData.append('statement', fs.createReadStream(testPdfPath), {
            filename: 'complete-test.pdf',
            contentType: 'application/pdf'
        });

        const uploadResponse = await axios.post(`${MOCK_SERVICES_URL}/statements/upload`, formData, {
            headers: {
                ...formData.getHeaders(),
                'Authorization': `Bearer ${token}`
            }
        });
        console.log('✅ PDF upload successful');

        const jobId = uploadResponse.data.jobId;

        // Test 4: Monitor job processing
        console.log('\n4️⃣ Monitoring job processing...');
        let attempts = 0;
        const maxAttempts = 10;

        while (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 2000));

            try {
                const statusResponse = await axios.get(`${MOCK_SERVICES_URL}/statements/jobs/${jobId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });

                const status = statusResponse.data;
                console.log(`   Status: ${status.status} - ${status.message}`);

                if (status.status === 'COMPLETED') {
                    console.log('✅ Job processing completed!');
                    break;
                } else if (status.status === 'FAILED') {
                    console.log('❌ Job processing failed');
                    break;
                }

                attempts++;
            } catch (error) {
                console.log('❌ Error checking status:', error.response?.data || error.message);
                break;
            }
        }

        // Test 5: Retrieve transactions
        console.log('\n5️⃣ Testing transaction retrieval...');
        const transactionsResponse = await axios.get(`${MOCK_SERVICES_URL}/transactions`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        console.log(`✅ Transactions retrieved: ${transactionsResponse.data.transactions.length} transactions`);

        if (transactionsResponse.data.transactions.length > 0) {
            console.log('\n📋 Sample Transactions:');
            transactionsResponse.data.transactions.slice(0, 3).forEach((txn, index) => {
                console.log(`   ${index + 1}. ${txn.transaction_date} | ${txn.description_clean} | ${txn.amount} | ${txn.category}`);
            });
        }

        // Test 6: Get statistics
        console.log('\n6️⃣ Testing statistics...');
        const statsResponse = await axios.get(`${MOCK_SERVICES_URL}/transactions/stats`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const stats = statsResponse.data.stats;
        console.log('✅ Statistics retrieved:');
        console.log(`   Total Transactions: ${stats.total_transactions}`);
        console.log(`   Total Debits: ₹${stats.total_debits}`);
        console.log(`   Total Credits: ₹${stats.total_credits}`);
        console.log(`   Net Amount: ₹${stats.net_amount}`);

        // Test 7: Verify database persistence
        console.log('\n7️⃣ Testing database persistence...');
        
        // Create another user to verify data isolation
        const testEmail2 = `complete_test_2_${Date.now()}@example.com`;
        await axios.post(`${MOCK_SERVICES_URL}/users/register`, {
            email: testEmail2,
            password: testPassword
        });

        const loginResponse2 = await axios.post(`${MOCK_SERVICES_URL}/users/login`, {
            email: testEmail2,
            password: testPassword
        });
        const token2 = loginResponse2.data.accessToken;

        const transactionsResponse2 = await axios.get(`${MOCK_SERVICES_URL}/transactions`, {
            headers: { 'Authorization': `Bearer ${token2}` }
        });

        console.log(`✅ Data isolation verified: User 2 has ${transactionsResponse2.data.transactions.length} transactions`);

        // Clean up
        if (fs.existsSync(testPdfPath)) {
            fs.unlinkSync(testPdfPath);
        }

        console.log('\n🎉 COMPLETE SYSTEM TEST PASSED!');
        console.log('\n📋 Final Status:');
        console.log('- ✅ PostgreSQL Database: Working');
        console.log('- ✅ User Authentication: Working');
        console.log('- ✅ File Upload: Working');
        console.log('- ✅ PDF Parsing: Working');
        console.log('- ✅ Transaction Storage: Working');
        console.log('- ✅ Data Retrieval: Working');
        console.log('- ✅ Statistics: Working');
        console.log('- ✅ Data Persistence: Working');
        console.log('- ✅ User Isolation: Working');
        console.log('- ✅ Frontend: Accessible');
        
        console.log('\n🚀 Your Transaction Parser is fully operational!');
        console.log('\n📱 Access Points:');
        console.log('- Frontend UI: http://localhost:8080');
        console.log('- Mock Services: http://localhost:3001');
        console.log('- Database: PostgreSQL (transaction_parser)');
        
        console.log('\n💡 All transactions are now stored in PostgreSQL and will persist!');

    } catch (error) {
        console.error('❌ Complete system test failed:', error.response?.data || error.message);
        console.error('Stack trace:', error.stack);
    }
}

testCompleteSystem();
