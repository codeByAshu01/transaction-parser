const PostgresDatabase = require('./postgres-database');
const { v4: uuidv4 } = require('uuid');

async function testPostgresConnection() {
    console.log('🔍 Testing PostgreSQL Connection\n');

    try {
        // Test database connection
        console.log('1️⃣ Testing database connection...');
        const db = new PostgresDatabase();
        await db.connect();
        console.log('✅ Database connection successful');

        // Test user creation
        console.log('\n2️⃣ Testing user creation...');
        const testEmail = `test_${Date.now()}@example.com`;
        const testUserId = uuidv4();
        const testPasswordHash = 'test_hash';

        await db.createUser(testUserId, testEmail, testPasswordHash);
        console.log('✅ User creation successful');

        // Test user retrieval
        console.log('\n3️⃣ Testing user retrieval...');
        const user = await db.getUserByEmail(testEmail);
        if (user) {
            console.log('✅ User retrieval successful:', user.email);
        } else {
            console.log('❌ User retrieval failed');
        }

        // Test transaction creation
        console.log('\n4️⃣ Testing transaction creation...');
                const testTransaction = {
          transaction_id: uuidv4(),
          user_id: testUserId,
          account_id: uuidv4(),
            transaction_date: '2023-01-01',
            description_raw: 'Test transaction',
            description_clean: 'Test',
            amount: 100.00,
            transaction_type: 'DEBIT',
            category: 'Test',
            is_upi: false
        };

        await db.createTransaction(testTransaction);
        console.log('✅ Transaction creation successful');

        // Test transaction retrieval
        console.log('\n5️⃣ Testing transaction retrieval...');
        const transactions = await db.getTransactionsByUserId(testUserId);
        console.log(`✅ Transaction retrieval successful: ${transactions.length} transactions`);

        // Test statistics
        console.log('\n6️⃣ Testing statistics...');
        const stats = await db.getTransactionStats(testUserId);
        console.log('✅ Statistics retrieval successful:', stats);

        // Close database connection
        await db.close();
        console.log('\n✅ All PostgreSQL tests passed!');

    } catch (error) {
        console.error('❌ PostgreSQL test failed:', error.message);
        console.error('Stack trace:', error.stack);
    }
}

testPostgresConnection();
