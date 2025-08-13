const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_BASE_URL = 'http://localhost:3000/v1';

// Test configuration
const TEST_CONFIG = {
  user: {
    email: 'test@example.com',
    password: 'password123'
  },
  testFiles: [
    'test-files/sample-hdfc-statement.csv',
    'test-files/sample-icici-statement.csv',
    'test-files/sample-sbi-statement.csv'
  ]
};

class APITester {
  constructor() {
    this.token = null;
    this.testResults = [];
  }

  async runAllTests() {
    console.log('🧪 Starting Comprehensive API Testing\n');
    console.log('=' .repeat(60));

    try {
      // Test 1: Authentication
      await this.testAuthentication();

      // Test 2: Different Bank Statements
      await this.testDifferentBankStatements();

      // Test 3: Transaction Categories
      await this.testTransactionCategories();

      // Test 4: Error Handling
      await this.testErrorHandling();

      // Test 5: Performance
      await this.testPerformance();

      // Print Results
      this.printResults();

    } catch (error) {
      console.log('❌ Test suite failed:', error.message);
    }
  }

  async testAuthentication() {
    console.log('\n🔐 Testing Authentication...');
    
    try {
      // Register user
      await this.registerUser();
      
      // Login user
      await this.loginUser();
      
      this.addResult('Authentication', 'PASS', 'User registration and login successful');
    } catch (error) {
      this.addResult('Authentication', 'FAIL', error.message);
    }
  }

  async testDifferentBankStatements() {
    console.log('\n🏦 Testing Different Bank Statements...');
    
    for (const filePath of TEST_CONFIG.testFiles) {
      const bankName = path.basename(filePath, '.csv').replace('sample-', '').toUpperCase();
      
      try {
        const jobId = await this.uploadStatement(filePath);
        await this.waitForJobCompletion(jobId);
        await this.verifyTransactions(jobId, bankName);
        
        this.addResult(`${bankName} Statement`, 'PASS', 'Successfully processed and parsed');
      } catch (error) {
        this.addResult(`${bankName} Statement`, 'FAIL', error.message);
      }
    }
  }

  async testTransactionCategories() {
    console.log('\n📊 Testing Transaction Categories...');
    
    try {
      const response = await axios.get(`${API_BASE_URL}/transactions`, {
        headers: { 'Authorization': `Bearer ${this.token}` },
        params: { startDate: '2023-01-01', endDate: '2023-01-31' }
      });

      const transactions = response.data.transactions || [];
      const categories = this.analyzeCategories(transactions);
      
      console.log('📈 Category Analysis:');
      Object.entries(categories).forEach(([category, count]) => {
        console.log(`   ${category}: ${count} transactions`);
      });

      this.addResult('Transaction Categories', 'PASS', `Found ${Object.keys(categories).length} categories`);
    } catch (error) {
      this.addResult('Transaction Categories', 'FAIL', error.message);
    }
  }

  async testErrorHandling() {
    console.log('\n⚠️  Testing Error Handling...');
    
    const errorTests = [
      { name: 'Invalid File Type', test: () => this.testInvalidFileType() },
      { name: 'Missing Authentication', test: () => this.testMissingAuth() },
      { name: 'Invalid Job ID', test: () => this.testInvalidJobId() }
    ];

    for (const errorTest of errorTests) {
      try {
        await errorTest.test();
        this.addResult(`Error Handling - ${errorTest.name}`, 'PASS', 'Properly handled error');
      } catch (error) {
        this.addResult(`Error Handling - ${errorTest.name}`, 'FAIL', error.message);
      }
    }
  }

  async testPerformance() {
    console.log('\n⚡ Testing Performance...');
    
    try {
      const startTime = Date.now();
      
      // Upload multiple files
      const uploadPromises = TEST_CONFIG.testFiles.map(file => this.uploadStatement(file));
      const jobIds = await Promise.all(uploadPromises);
      
      // Wait for all jobs to complete
      await Promise.all(jobIds.map(jobId => this.waitForJobCompletion(jobId)));
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      this.addResult('Performance', 'PASS', `Processed ${jobIds.length} files in ${duration}ms`);
    } catch (error) {
      this.addResult('Performance', 'FAIL', error.message);
    }
  }

  // Helper methods
  async registerUser() {
    try {
      await axios.post(`${API_BASE_URL}/auth/register`, TEST_CONFIG.user);
      console.log('✅ User registered successfully');
    } catch (error) {
      if (error.response?.status === 409) {
        console.log('ℹ️  User already exists');
      } else {
        throw new Error(`Registration failed: ${error.response?.data?.message || error.message}`);
      }
    }
  }

  async loginUser() {
    const response = await axios.post(`${API_BASE_URL}/auth/login`, TEST_CONFIG.user);
    this.token = response.data.access_token;
    console.log('✅ User logged in successfully');
  }

  async uploadStatement(filePath) {
    const fileContent = fs.readFileSync(filePath);
    const formData = new FormData();
    
    formData.append('statement', fileContent, {
      filename: path.basename(filePath),
      contentType: 'text/csv'
    });
    formData.append('password', '');

    const response = await axios.post(`${API_BASE_URL}/statements/upload`, formData, {
      headers: {
        'Authorization': `Bearer ${this.token}`,
        ...formData.getHeaders()
      }
    });

    return response.data.jobId;
  }

  async waitForJobCompletion(jobId, maxAttempts = 30) {
    for (let i = 0; i < maxAttempts; i++) {
      const response = await axios.get(`${API_BASE_URL}/statements/jobs/${jobId}`, {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });

      const status = response.data.status;
      console.log(`   Job ${jobId}: ${status}`);

      if (status === 'COMPLETED') {
        return response.data;
      } else if (status === 'FAILED') {
        throw new Error(`Job failed: ${response.data.message}`);
      }

      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
    }

    throw new Error('Job timeout');
  }

  async verifyTransactions(jobId, bankName) {
    const response = await axios.get(`${API_BASE_URL}/transactions`, {
      headers: { 'Authorization': `Bearer ${this.token}` },
      params: { startDate: '2023-01-01', endDate: '2023-01-31' }
    });

    const transactions = response.data.transactions || [];
    console.log(`   ${bankName}: Found ${transactions.length} transactions`);
  }

  analyzeCategories(transactions) {
    const categories = {};
    transactions.forEach(tx => {
      const category = tx.category || 'Uncategorized';
      categories[category] = (categories[category] || 0) + 1;
    });
    return categories;
  }

  async testInvalidFileType() {
    const formData = new FormData();
    formData.append('statement', Buffer.from('invalid file content'), {
      filename: 'test.txt',
      contentType: 'text/plain'
    });

    try {
      await axios.post(`${API_BASE_URL}/statements/upload`, formData, {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          ...formData.getHeaders()
        }
      });
      throw new Error('Should have rejected invalid file type');
    } catch (error) {
      if (error.response?.status === 400) {
        console.log('✅ Properly rejected invalid file type');
      } else {
        throw error;
      }
    }
  }

  async testMissingAuth() {
    try {
      await axios.get(`${API_BASE_URL}/transactions`);
      throw new Error('Should have required authentication');
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('✅ Properly required authentication');
      } else {
        throw error;
      }
    }
  }

  async testInvalidJobId() {
    try {
      await axios.get(`${API_BASE_URL}/statements/jobs/invalid-job-id`, {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      throw new Error('Should have rejected invalid job ID');
    } catch (error) {
      if (error.response?.status === 404) {
        console.log('✅ Properly rejected invalid job ID');
      } else {
        throw error;
      }
    }
  }

  addResult(test, status, message) {
    this.testResults.push({ test, status, message });
  }

  printResults() {
    console.log('\n' + '='.repeat(60));
    console.log('📋 TEST RESULTS SUMMARY');
    console.log('='.repeat(60));

    const passed = this.testResults.filter(r => r.status === 'PASS').length;
    const failed = this.testResults.filter(r => r.status === 'FAIL').length;
    const total = this.testResults.length;

    this.testResults.forEach(result => {
      const icon = result.status === 'PASS' ? '✅' : '❌';
      console.log(`${icon} ${result.test}: ${result.message}`);
    });

    console.log('\n' + '='.repeat(60));
    console.log(`📊 SUMMARY: ${passed}/${total} tests passed`);
    console.log('='.repeat(60));

    if (failed > 0) {
      console.log('\n❌ Some tests failed. Please check the API implementation.');
      process.exit(1);
    } else {
      console.log('\n🎉 All tests passed! The API is working correctly.');
    }
  }
}

// Check if API is running
async function checkAPIHealth() {
  try {
    await axios.get('http://localhost:3000/api');
    console.log('✅ API is running and accessible');
    return true;
  } catch (error) {
    console.log('❌ API is not accessible. Please make sure the API Gateway is running on port 3000');
    console.log('💡 To start the API Gateway, run: cd services/api-gateway && npm run start:dev');
    return false;
  }
}

// Main execution
async function main() {
  console.log('🔍 Checking API availability...');
  const isHealthy = await checkAPIHealth();
  
  if (isHealthy) {
    const tester = new APITester();
    await tester.runAllTests();
  }
}

main().catch(console.error);
