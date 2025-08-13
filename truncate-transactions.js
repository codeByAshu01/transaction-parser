const { Pool } = require('pg');

// Database configuration
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  user: 'ashutosh',
  password: '',
  database: 'transaction_parser'
});

async function truncateTransactions() {
  const client = await pool.connect();
  
  try {
    console.log('🗄️  Connecting to PostgreSQL database...');
    
    // Start transaction
    await client.query('BEGIN');
    
    console.log('🧹 Truncating transactions table...');
    await client.query('TRUNCATE TABLE transactions RESTART IDENTITY CASCADE');
    
    console.log('🧹 Truncating jobs table...');
    await client.query('TRUNCATE TABLE jobs RESTART IDENTITY CASCADE');
    
    console.log('🧹 Truncating accounts table...');
    await client.query('TRUNCATE TABLE accounts RESTART IDENTITY CASCADE');
    
    // Keep users table intact (don't truncate users)
    console.log('✅ Users table preserved (not truncated)');
    
    // Commit transaction
    await client.query('COMMIT');
    
    console.log('✅ All transaction data cleared successfully!');
    console.log('📊 Database is now fresh and ready for new uploads');
    
  } catch (error) {
    // Rollback on error
    await client.query('ROLLBACK');
    console.error('❌ Error truncating data:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the truncation
truncateTransactions()
  .then(() => {
    console.log('🎉 Database cleanup completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Database cleanup failed:', error);
    process.exit(1);
  });
