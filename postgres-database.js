const { Pool } = require('pg');
const { v4: uuidv4 } = require('uuid');

class PostgresDatabase {
    constructor() {
        this.pool = new Pool({
            user: process.env.POSTGRES_USER || 'ashutosh',
            host: process.env.POSTGRES_HOST || 'localhost',
            database: process.env.POSTGRES_DB || 'transaction_parser',
            password: process.env.POSTGRES_PASSWORD || '',
            port: process.env.POSTGRES_PORT || 5432,
        });
    }

    async connect() {
        await this.initDatabase();
    }

    async initDatabase() {
        console.log('🗄️  Initializing PostgreSQL Database...');

        try {
            // Create transaction_type_enum if it doesn't exist
            await this.pool.query(`
                DO $$ BEGIN
                    CREATE TYPE transaction_type_enum AS ENUM ('DEBIT', 'CREDIT');
                EXCEPTION
                    WHEN duplicate_object THEN null;
                END $$;
            `);

            // Create users table
            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS users (
                    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    email VARCHAR(255) UNIQUE NOT NULL,
                    password_hash VARCHAR(255) NOT NULL,
                    created_at TIMESTAMPTZ DEFAULT NOW()
                )
            `);

            // Create accounts table
            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS accounts (
                    account_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    user_id UUID NOT NULL REFERENCES users(user_id),
                    account_name VARCHAR(100) NOT NULL,
                    institution VARCHAR(100) NOT NULL,
                    account_type VARCHAR(50) NOT NULL,
                    account_number_masked VARCHAR(20),
                    created_at TIMESTAMPTZ DEFAULT NOW()
                )
            `);

            // Create transactions table
            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS transactions (
                    transaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    user_id UUID NOT NULL REFERENCES users(user_id),
                    account_id UUID,
                    transaction_date DATE NOT NULL,
                    description_raw TEXT NOT NULL,
                    description_clean VARCHAR(255),
                    amount NUMERIC(20, 2) NOT NULL,
                    transaction_type transaction_type_enum NOT NULL,
                    category VARCHAR(100),
                    is_upi BOOLEAN DEFAULT FALSE,
                    created_at TIMESTAMPTZ DEFAULT NOW()
                )
            `);

            // Create jobs table
            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS jobs (
                    job_id TEXT PRIMARY KEY,
                    user_id UUID NOT NULL REFERENCES users(user_id),
                    status VARCHAR(50) NOT NULL,
                    file_name TEXT,
                    file_path TEXT,
                    message TEXT,
                    created_at TIMESTAMPTZ DEFAULT NOW(),
                    updated_at TIMESTAMPTZ DEFAULT NOW()
                )
            `);

            // Create indexes
            await this.pool.query(`
                CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
                CREATE INDEX IF NOT EXISTS idx_transactions_transaction_date ON transactions(transaction_date);
                CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
                CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON jobs(user_id);
            `);

            console.log('✅ PostgreSQL Database initialized successfully');
        } catch (error) {
            console.error('❌ Database initialization failed:', error);
            throw error;
        }
    }

    // User operations
    async createUser(userId, email, passwordHash) {
        const query = `
            INSERT INTO users (user_id, email, password_hash)
            VALUES ($1, $2, $3)
        `;
        return this.pool.query(query, [userId, email, passwordHash]);
    }

    async getUserByEmail(email) {
        const query = 'SELECT * FROM users WHERE email = $1';
        const result = await this.pool.query(query, [email]);
        return result.rows[0];
    }

    async getUserById(userId) {
        const query = 'SELECT * FROM users WHERE user_id = $1';
        const result = await this.pool.query(query, [userId]);
        return result.rows[0];
    }

    // Job operations
    async createJob(jobId, userId, fileName, filePath) {
        const query = `
            INSERT INTO jobs (job_id, user_id, status, file_name, file_path)
            VALUES ($1, $2, 'QUEUED', $3, $4)
        `;
        return this.pool.query(query, [jobId, userId, fileName, filePath]);
    }

    async updateJobStatus(jobId, status, message) {
        const query = `
            UPDATE jobs 
            SET status = $1, message = $2, updated_at = NOW()
            WHERE job_id = $3
        `;
        return this.pool.query(query, [status, message, jobId]);
    }

    async getJob(jobId) {
        const query = 'SELECT * FROM jobs WHERE job_id = $1';
        const result = await this.pool.query(query, [jobId]);
        return result.rows[0];
    }

    // Transaction operations
    async createTransaction(transaction) {
        const query = `
            INSERT INTO transactions (
                transaction_id, user_id, account_id, transaction_date,
                description_raw, description_clean, amount, transaction_type,
                category, is_upi
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        `;
        
        return this.pool.query(query, [
            transaction.transaction_id,
            transaction.user_id,
            transaction.account_id,
            transaction.transaction_date,
            transaction.description_raw,
            transaction.description_clean,
            transaction.amount,
            transaction.transaction_type,
            transaction.category,
            transaction.is_upi
        ]);
    }

    async getTransactionsByUserId(userId, limit = 100, offset = 0) {
        const query = `
            SELECT * FROM transactions 
            WHERE user_id = $1 
            ORDER BY transaction_date DESC, created_at DESC
            LIMIT $2 OFFSET $3
        `;
        const result = await this.pool.query(query, [userId, limit, offset]);
        return result.rows;
    }

    async getTransactionCountByUserId(userId) {
        const query = 'SELECT COUNT(*) as count FROM transactions WHERE user_id = $1';
        const result = await this.pool.query(query, [userId]);
        return parseInt(result.rows[0].count);
    }

    // Cleanup operations
    async deleteTransactionsByUserId(userId) {
        const query = 'DELETE FROM transactions WHERE user_id = $1';
        return this.pool.query(query, [userId]);
    }

    async deleteJobsByUserId(userId) {
        const query = 'DELETE FROM jobs WHERE user_id = $1';
        return this.pool.query(query, [userId]);
    }

    // Statistics
    async getTransactionStats(userId) {
        const query = `
            SELECT 
                COUNT(*) as total_transactions,
                SUM(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE 0 END) as total_debits,
                SUM(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE 0 END) as total_credits,
                COUNT(CASE WHEN transaction_type = 'DEBIT' THEN 1 END) as debit_count,
                COUNT(CASE WHEN transaction_type = 'CREDIT' THEN 1 END) as credit_count
            FROM transactions 
            WHERE user_id = $1
        `;
        const result = await this.pool.query(query, [userId]);
        return result.rows[0];
    }

        async getCategoryStats(userId) {
        const query = `
            SELECT 
                category,
                COUNT(*) as count,
                SUM(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE 0 END) as total_debit,
                SUM(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE 0 END) as total_credit
            FROM transactions 
            WHERE user_id = $1 AND category IS NOT NULL
            GROUP BY category 
            ORDER BY count DESC
        `;
        const result = await this.pool.query(query, [userId]);
        return result.rows;
    }

    async getMonthlyTrends(userId) {
        const query = `
            SELECT 
                DATE_TRUNC('month', transaction_date) as month,
                COUNT(*) as transaction_count,
                SUM(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE 0 END) as total_debits,
                SUM(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE 0 END) as total_credits,
                AVG(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE NULL END) as avg_debit,
                AVG(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE NULL END) as avg_credit
            FROM transactions 
            WHERE user_id = $1
            GROUP BY DATE_TRUNC('month', transaction_date)
            ORDER BY month DESC
            LIMIT 12
        `;
        const result = await this.pool.query(query, [userId]);
        return result.rows.map(row => ({
            ...row,
            month: row.month.toISOString().split('T')[0].substring(0, 7), // YYYY-MM format
            net_amount: parseFloat(row.total_credits || 0) - parseFloat(row.total_debits || 0)
        }));
    }

    async getWeeklyTrends(userId) {
        const query = `
            SELECT 
                DATE_TRUNC('week', transaction_date) as week,
                COUNT(*) as transaction_count,
                SUM(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE 0 END) as total_debits,
                SUM(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE 0 END) as total_credits,
                AVG(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE NULL END) as avg_debit,
                AVG(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE NULL END) as avg_credit
            FROM transactions 
            WHERE user_id = $1
            GROUP BY DATE_TRUNC('week', transaction_date)
            ORDER BY week DESC
            LIMIT 12
        `;
        const result = await this.pool.query(query, [userId]);
        return result.rows.map(row => ({
            ...row,
            week: row.week.toISOString().split('T')[0], // YYYY-MM-DD format
            net_amount: parseFloat(row.total_credits || 0) - parseFloat(row.total_debits || 0)
        }));
    }

    async getExpenseBreakdown(userId) {
        const query = `
            SELECT 
                category,
                COUNT(*) as transaction_count,
                SUM(amount) as total_amount,
                AVG(amount) as avg_amount,
                MIN(amount) as min_amount,
                MAX(amount) as max_amount,
                SUM(CASE WHEN is_upi = true THEN amount ELSE 0 END) as upi_amount,
                COUNT(CASE WHEN is_upi = true THEN 1 END) as upi_count
            FROM transactions 
            WHERE user_id = $1 AND transaction_type = 'DEBIT' AND category IS NOT NULL
            GROUP BY category 
            ORDER BY total_amount DESC
        `;
        const result = await this.pool.query(query, [userId]);
        return result.rows;
    }

    async close() {
        await this.pool.end();
    }
}

module.exports = PostgresDatabase;
