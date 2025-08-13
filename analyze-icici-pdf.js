const fs = require('fs-extra');
const pdfParse = require('pdf-parse');
const path = require('path');

async function analyzeICICIPDF() {
    console.log('🔍 Analyzing ICICI PDF Content\n');
    
    // Look for uploaded PDF files
    const uploadsDir = './uploads';
    const files = await fs.readdir(uploadsDir);
    const pdfFiles = files.filter(file => file.endsWith('.pdf'));
    
    if (pdfFiles.length === 0) {
        console.log('❌ No PDF files found in uploads directory');
        return;
    }
    
    console.log(`📁 Found ${pdfFiles.length} PDF files:`);
    pdfFiles.forEach(file => console.log(`   - ${file}`));
    
    // Analyze the most recent PDF
    const latestPDF = pdfFiles[pdfFiles.length - 1];
    const pdfPath = path.join(uploadsDir, latestPDF);
    
    console.log(`\n📄 Analyzing: ${latestPDF}`);
    
    try {
        const dataBuffer = await fs.readFile(pdfPath);
        const data = await pdfParse(dataBuffer);
        
        console.log(`\n📊 PDF Info:`);
        console.log(`   - Pages: ${data.numpages}`);
        console.log(`   - Characters: ${data.text.length}`);
        console.log(`   - File size: ${(dataBuffer.length / 1024 / 1024).toFixed(2)} MB`);
        
        // Split into lines and analyze
        const lines = data.text.split('\n').filter(line => line.trim());
        
        console.log(`\n📝 Content Analysis:`);
        console.log(`   - Total lines: ${lines.length}`);
        
        // Show first 50 lines to understand structure
        console.log('\n🔍 First 50 lines:');
        lines.slice(0, 50).forEach((line, index) => {
            console.log(`${(index + 1).toString().padStart(3, ' ')}: ${line}`);
        });
        
        // Look for transaction patterns
        console.log('\n🔍 Looking for transaction patterns...');
        
        // Pattern 1: Date patterns
        const datePatterns = lines.filter(line => /\d{2}-\d{2}-\d{4}/.test(line));
        console.log(`\n📅 Lines with dates (DD-MM-YYYY): ${datePatterns.length}`);
        datePatterns.slice(0, 10).forEach((line, index) => {
            console.log(`${index + 1}: ${line}`);
        });
        
        // Pattern 2: Amount patterns
        const amountPatterns = lines.filter(line => /\d{1,3}(?:,\d{3})*(?:\.\d{2})?/.test(line));
        console.log(`\n💰 Lines with amounts: ${amountPatterns.length}`);
        amountPatterns.slice(0, 10).forEach((line, index) => {
            console.log(`${index + 1}: ${line}`);
        });
        
        // Pattern 3: UPI patterns
        const upiPatterns = lines.filter(line => /upi/i.test(line));
        console.log(`\n📱 Lines with UPI: ${upiPatterns.length}`);
        upiPatterns.slice(0, 10).forEach((line, index) => {
            console.log(`${index + 1}: ${line}`);
        });
        
        // Pattern 4: Transaction table headers
        const headerPatterns = lines.filter(line => 
            /date|description|particulars|deposits|withdrawals|balance|debit|credit/i.test(line)
        );
        console.log(`\n📋 Lines with transaction headers: ${headerPatterns.length}`);
        headerPatterns.slice(0, 10).forEach((line, index) => {
            console.log(`${index + 1}: ${line}`);
        });
        
        // Look for specific ICICI patterns
        console.log('\n🏦 ICICI-specific patterns:');
        
        // Look for account number patterns
        const accountPatterns = lines.filter(line => /\d{10,}/.test(line));
        console.log(`\n🏦 Lines with account numbers: ${accountPatterns.length}`);
        accountPatterns.slice(0, 5).forEach((line, index) => {
            console.log(`${index + 1}: ${line}`);
        });
        
        // Look for transaction table structure
        console.log('\n📊 Transaction table analysis:');
        let inTransactionTable = false;
        let transactionLines = [];
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            
            // Check if we're entering a transaction table
            if (/date|particulars|deposits|withdrawals|balance/i.test(line.toLowerCase()) && 
                /\d{2}-\d{2}-\d{4}/.test(line)) {
                inTransactionTable = true;
                console.log(`\n📋 Transaction table starts at line ${i + 1}:`);
                console.log(`   ${line}`);
            }
            
            // Collect transaction lines
            if (inTransactionTable && /\d{2}-\d{2}-\d{4}/.test(line)) {
                transactionLines.push({ lineNumber: i + 1, content: line });
            }
            
            // Stop if we hit a non-transaction line
            if (inTransactionTable && !/\d{2}-\d{2}-\d{4}/.test(line) && line.trim().length > 0) {
                inTransactionTable = false;
            }
        }
        
        console.log(`\n📈 Found ${transactionLines.length} potential transaction lines:`);
        transactionLines.slice(0, 20).forEach(({ lineNumber, content }) => {
            console.log(`${lineNumber.toString().padStart(3, ' ')}: ${content}`);
        });
        
        // Try to parse some sample transactions
        console.log('\n🔧 Testing transaction parsing:');
        transactionLines.slice(0, 5).forEach(({ lineNumber, content }) => {
            console.log(`\nLine ${lineNumber}: ${content}`);
            
            // Try different patterns
            const patterns = [
                /(\d{2}-\d{2}-\d{4})\s+(.+?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/,
                /(\d{2}-\d{2}-\d{4})\s+(.+?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/,
                /(\d{2}-\d{2}-\d{4})\s+(\w+)\s+(.+?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+([+-]?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/
            ];
            
            patterns.forEach((pattern, index) => {
                const match = content.match(pattern);
                if (match) {
                    console.log(`  Pattern ${index + 1}: ✅ ${match.slice(1).join(' | ')}`);
                } else {
                    console.log(`  Pattern ${index + 1}: ❌ No match`);
                }
            });
        });
        
    } catch (error) {
        console.error('❌ Error analyzing PDF:', error.message);
    }
}

// Run the analysis
analyzeICICIPDF().catch(console.error);
