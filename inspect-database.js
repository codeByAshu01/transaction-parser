const Database = require('better-sqlite3');
const path = require('path');

function inspectDatabase() {
    console.log('🔍 Inspecting Mock Database\n');

    try {
        const dbPath = path.join(__dirname, 'data', 'mock-transactions.db');
        const db = new Database(dbPath);

        // Check users
        console.log('👥 Users:');
        const users = db.prepare('SELECT user_id, email, created_at FROM users').all();
        users.forEach((user, index) => {
            console.log(`   ${index + 1}. ${user.email} (${user.user_id}) - ${user.created_at}`);
        });

        // Check jobs
        console.log('\n📋 Jobs:');
        const jobs = db.prepare('SELECT job_id, user_id, status, file_name, message, created_at FROM jobs').all();
        jobs.forEach((job, index) => {
            console.log(`   ${index + 1}. ${job.job_id} - ${job.status} - ${job.file_name}`);
            console.log(`      Message: ${job.message}`);
            console.log(`      Created: ${job.created_at}`);
        });

        // Check transactions
        console.log('\n💰 Transactions:');
        const transactions = db.prepare(`
            SELECT transaction_id, user_id, transaction_date, description_clean, 
                   amount, transaction_type, category, created_at 
            FROM transactions 
            ORDER BY created_at DESC
        `).all();
        
        transactions.forEach((txn, index) => {
            console.log(`   ${index + 1}. ${txn.transaction_date} | ${txn.description_clean} | ${txn.amount} | ${txn.category} | ${txn.transaction_type}`);
        });

        // Get statistics
        console.log('\n📊 Statistics:');
        const stats = db.prepare(`
            SELECT 
                COUNT(*) as total_transactions,
                SUM(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE 0 END) as total_debits,
                SUM(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE 0 END) as total_credits,
                COUNT(CASE WHEN transaction_type = 'DEBIT' THEN 1 END) as debit_count,
                COUNT(CASE WHEN transaction_type = 'CREDIT' THEN 1 END) as credit_count
            FROM transactions
        `).get();

        console.log(`   Total Transactions: ${stats.total_transactions}`);
        console.log(`   Total Debits: ₹${stats.total_debits || 0}`);
        console.log(`   Total Credits: ₹${stats.total_credits || 0}`);
        console.log(`   Debit Count: ${stats.debit_count}`);
        console.log(`   Credit Count: ${stats.credit_count}`);
        console.log(`   Net Amount: ₹${(stats.total_credits || 0) - (stats.total_debits || 0)}`);

        // Category breakdown
        console.log('\n📈 Category Breakdown:');
        const categories = db.prepare(`
            SELECT category, COUNT(*) as count, 
                   SUM(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE 0 END) as total_debit,
                   SUM(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE 0 END) as total_credit
            FROM transactions 
            WHERE category IS NOT NULL
            GROUP BY category
            ORDER BY count DESC
        `).all();

        categories.forEach(cat => {
            console.log(`   ${cat.category}: ${cat.count} transactions (₹${cat.total_debit || 0} debits, ₹${cat.total_credit || 0} credits)`);
        });

        db.close();

        console.log('\n✅ Database inspection complete!');
        console.log('🗄️  Database file: data/mock-transactions.db');
        console.log('💾 All data is now persistently stored in SQLite database');

    } catch (error) {
        console.error('❌ Database inspection failed:', error.message);
    }
}

inspectDatabase();
