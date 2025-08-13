const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs-extra');

class MockDatabase {
    constructor() {
        // Ensure database directory exists
        const dbDir = path.join(__dirname, 'data');
        fs.ensureDirSync(dbDir);
        
        // Initialize database
        this.db = new Database(path.join(dbDir, 'mock-transactions.db'));
        this.initDatabase();
    }

    initDatabase() {
        console.log('🗄️  Initializing Mock Database...');

        // Create users table
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create jobs table
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS jobs (
                job_id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                status TEXT NOT NULL,
                file_name TEXT,
                file_path TEXT,
                message TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (user_id)
            )
        `);

        // Create transactions table
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS transactions (
                transaction_id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                account_id TEXT,
                transaction_date TEXT NOT NULL,
                description_raw TEXT NOT NULL,
                description_clean TEXT,
                amount REAL NOT NULL,
                transaction_type TEXT NOT NULL,
                category TEXT,
                is_upi BOOLEAN DEFAULT FALSE,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (user_id)
            )
        `);

        // Create indexes
        this.db.exec(`
            CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions (user_id);
            CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions (transaction_date);
            CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON jobs (user_id);
        `);

        console.log('✅ Database initialized successfully');
    }

    // User operations
    createUser(userId, email, passwordHash) {
        const stmt = this.db.prepare(`
            INSERT INTO users (user_id, email, password_hash)
            VALUES (?, ?, ?)
        `);
        return stmt.run(userId, email, passwordHash);
    }

    getUserByEmail(email) {
        const stmt = this.db.prepare('SELECT * FROM users WHERE email = ?');
        return stmt.get(email);
    }

    getUserById(userId) {
        const stmt = this.db.prepare('SELECT * FROM users WHERE user_id = ?');
        return stmt.get(userId);
    }

    // Job operations
    createJob(jobId, userId, fileName, filePath) {
        const stmt = this.db.prepare(`
            INSERT INTO jobs (job_id, user_id, status, file_name, file_path)
            VALUES (?, ?, 'QUEUED', ?, ?)
        `);
        return stmt.run(jobId, userId, fileName, filePath);
    }

    updateJobStatus(jobId, status, message) {
        const stmt = this.db.prepare(`
            UPDATE jobs 
            SET status = ?, message = ?, updated_at = CURRENT_TIMESTAMP
            WHERE job_id = ?
        `);
        return stmt.run(status, message, jobId);
    }

    getJob(jobId) {
        const stmt = this.db.prepare('SELECT * FROM jobs WHERE job_id = ?');
        return stmt.get(jobId);
    }

    // Transaction operations
    createTransaction(transaction) {
        const stmt = this.db.prepare(`
            INSERT INTO transactions (
                transaction_id, user_id, account_id, transaction_date,
                description_raw, description_clean, amount, transaction_type,
                category, is_upi
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        
        return stmt.run(
            transaction.transaction_id,
            transaction.user_id,
            transaction.account_id,
            transaction.transaction_date,
            transaction.description_raw,
            transaction.description_clean,
            transaction.amount,
            transaction.transaction_type,
            transaction.category,
            transaction.is_upi ? 1 : 0
        );
    }

    getTransactionsByUserId(userId, limit = 100, offset = 0) {
        const stmt = this.db.prepare(`
            SELECT * FROM transactions 
            WHERE user_id = ? 
            ORDER BY transaction_date DESC, created_at DESC
            LIMIT ? OFFSET ?
        `);
        return stmt.all(userId, limit, offset);
    }

    getTransactionCountByUserId(userId) {
        const stmt = this.db.prepare('SELECT COUNT(*) as count FROM transactions WHERE user_id = ?');
        return stmt.get(userId).count;
    }

    // Cleanup operations
    deleteTransactionsByUserId(userId) {
        const stmt = this.db.prepare('DELETE FROM transactions WHERE user_id = ?');
        return stmt.run(userId);
    }

    deleteJobsByUserId(userId) {
        const stmt = this.db.prepare('DELETE FROM jobs WHERE user_id = ?');
        return stmt.run(userId);
    }

    // Statistics
    getTransactionStats(userId) {
        const stmt = this.db.prepare(`
            SELECT 
                COUNT(*) as total_transactions,
                SUM(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE 0 END) as total_debits,
                SUM(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE 0 END) as total_credits,
                COUNT(CASE WHEN transaction_type = 'DEBIT' THEN 1 END) as debit_count,
                COUNT(CASE WHEN transaction_type = 'CREDIT' THEN 1 END) as credit_count
            FROM transactions 
            WHERE user_id = ?
        `);
        return stmt.get(userId);
    }

    getCategoryStats(userId) {
        const stmt = this.db.prepare(`
            SELECT 
                category,
                COUNT(*) as count,
                SUM(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE 0 END) as total_debit,
                SUM(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE 0 END) as total_credit
            FROM transactions 
            WHERE user_id = ? AND category IS NOT NULL
            GROUP BY category
            ORDER BY count DESC
        `);
        return stmt.all(userId);
    }

    close() {
        this.db.close();
    }
}

module.exports = MockDatabase;
