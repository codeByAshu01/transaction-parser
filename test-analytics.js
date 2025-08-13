const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_BASE_URL = 'http://localhost:3001';

async function testAnalytics() {
    console.log('🧪 Testing Analytics Dashboard...\n');

    try {
        // Step 1: Register a test user
        console.log('1️⃣ Registering test user...');
        const registerResponse = await fetch(`${API_BASE_URL}/users/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'analytics-test@example.com',
                password: 'testpass123'
            })
        });

        if (!registerResponse.ok) {
            console.log('⚠️  User might already exist, proceeding with login...');
        }

        // Step 2: Login
        console.log('2️⃣ Logging in...');
        const loginResponse = await fetch(`${API_BASE_URL}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'analytics-test@example.com',
                password: 'testpass123'
            })
        });

        if (!loginResponse.ok) {
            throw new Error('Login failed');
        }

        const loginData = await loginResponse.json();
        const token = loginData.accessToken;
        console.log('✅ Login successful');

        // Step 3: Upload a test PDF to generate data
        console.log('3️⃣ Uploading test PDF for analytics data...');
        
        // Create a simple test PDF with multiple transactions
        const testPdfPath = path.join(__dirname, 'test-analytics.pdf');
        
        // Create form data
        const formData = new FormData();
        formData.append('statement', fs.createReadStream(testPdfPath));
        formData.append('transactionType', 'bank');
        formData.append('bankName', 'icici');

        const uploadResponse = await fetch(`${API_BASE_URL}/statements/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                ...formData.getHeaders()
            },
            body: formData
        });

        if (!uploadResponse.ok) {
            throw new Error('Upload failed');
        }

        const uploadData = await uploadResponse.json();
        const jobId = uploadData.jobId;
        console.log('✅ Upload successful, job ID:', jobId);

        // Step 4: Wait for processing
        console.log('4️⃣ Waiting for processing to complete...');
        let jobStatus = 'QUEUED';
        let attempts = 0;
        
        while (jobStatus !== 'COMPLETED' && attempts < 30) {
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            const statusResponse = await fetch(`${API_BASE_URL}/statements/jobs/${jobId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (statusResponse.ok) {
                const statusData = await statusResponse.json();
                jobStatus = statusData.status;
                console.log(`📊 Job status: ${jobStatus}`);
                
                if (jobStatus === 'FAILED') {
                    throw new Error('Job processing failed');
                }
            }
            
            attempts++;
        }

        if (jobStatus !== 'COMPLETED') {
            throw new Error('Job processing timeout');
        }

        console.log('✅ Processing completed');

        // Step 5: Test Analytics Endpoints
        console.log('5️⃣ Testing Analytics Endpoints...\n');

        // Test main stats endpoint
        console.log('📊 Testing main stats endpoint...');
        const statsResponse = await fetch(`${API_BASE_URL}/transactions/stats`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (statsResponse.ok) {
            const statsData = await statsResponse.json();
            console.log('✅ Main stats endpoint working');
            console.log(`   - Total transactions: ${statsData.stats.total_transactions}`);
            console.log(`   - Total debits: ₹${statsData.stats.total_debits}`);
            console.log(`   - Total credits: ₹${statsData.stats.total_credits}`);
            console.log(`   - Categories: ${statsData.categories.length}`);
            console.log(`   - Monthly trends: ${statsData.monthlyTrends.length}`);
            console.log(`   - Weekly trends: ${statsData.weeklyTrends.length}`);
            console.log(`   - Expense breakdown: ${statsData.expenseBreakdown.length}`);
        } else {
            console.log('❌ Main stats endpoint failed');
        }

        // Test monthly trends endpoint
        console.log('\n📈 Testing monthly trends endpoint...');
        const monthlyResponse = await fetch(`${API_BASE_URL}/transactions/monthly-trends`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (monthlyResponse.ok) {
            const monthlyData = await monthlyResponse.json();
            console.log('✅ Monthly trends endpoint working');
            console.log(`   - Monthly data points: ${monthlyData.monthlyTrends.length}`);
            if (monthlyData.monthlyTrends.length > 0) {
                const latest = monthlyData.monthlyTrends[0];
                console.log(`   - Latest month: ${latest.month}`);
                console.log(`   - Transactions: ${latest.transaction_count}`);
                console.log(`   - Total debits: ₹${latest.total_debits}`);
            }
        } else {
            console.log('❌ Monthly trends endpoint failed');
        }

        // Test weekly trends endpoint
        console.log('\n📅 Testing weekly trends endpoint...');
        const weeklyResponse = await fetch(`${API_BASE_URL}/transactions/weekly-trends`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (weeklyResponse.ok) {
            const weeklyData = await weeklyResponse.json();
            console.log('✅ Weekly trends endpoint working');
            console.log(`   - Weekly data points: ${weeklyData.weeklyTrends.length}`);
            if (weeklyData.weeklyTrends.length > 0) {
                const latest = weeklyData.weeklyTrends[0];
                console.log(`   - Latest week: ${latest.week}`);
                console.log(`   - Transactions: ${latest.transaction_count}`);
                console.log(`   - Total debits: ₹${latest.total_debits}`);
            }
        } else {
            console.log('❌ Weekly trends endpoint failed');
        }

        // Test expense breakdown endpoint
        console.log('\n💰 Testing expense breakdown endpoint...');
        const expenseResponse = await fetch(`${API_BASE_URL}/transactions/expense-breakdown`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (expenseResponse.ok) {
            const expenseData = await expenseResponse.json();
            console.log('✅ Expense breakdown endpoint working');
            console.log(`   - Expense categories: ${expenseData.expenseBreakdown.length}`);
            if (expenseData.expenseBreakdown.length > 0) {
                expenseData.expenseBreakdown.forEach(exp => {
                    console.log(`   - ${exp.category}: ₹${exp.total_amount} (${exp.transaction_count} transactions)`);
                });
            }
        } else {
            console.log('❌ Expense breakdown endpoint failed');
        }

        console.log('\n🎉 Analytics testing completed successfully!');
        console.log('\n📱 You can now:');
        console.log('   1. Open http://localhost:8080 in your browser');
        console.log('   2. Login with: analytics-test@example.com / testpass123');
        console.log('   3. View the Analytics Dashboard with charts and trends');
        console.log('   4. Switch between Monthly Trends, Weekly Trends, Category Breakdown, and Expense Analysis tabs');

    } catch (error) {
        console.error('❌ Analytics test failed:', error.message);
    }
}

// Run the test
testAnalytics().catch(console.error);
