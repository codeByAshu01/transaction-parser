const fs = require('fs');
const PDFDocument = require('pdfkit');

function createTestPDF() {
  const doc = new PDFDocument();
  const stream = fs.createWriteStream('test-statement.pdf');
  
  doc.pipe(stream);
  
  // Add content to PDF
  doc.fontSize(16).text('Bank Statement', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text('Account: 1234567890');
  doc.text('Date: 2023-01-01');
  doc.moveDown();
  
  doc.fontSize(14).text('Transaction Summary');
  doc.moveDown();
  
  const transactions = [
    { date: '2023-01-01', desc: 'UPI/PAY/AMAZON/123456789', amount: '-1500.00', type: 'DEBIT' },
    { date: '2023-01-02', desc: 'UPI/PAY/FLIPKART/987654321', amount: '-2500.00', type: 'DEBIT' },
    { date: '2023-01-03', desc: 'SALARY/CREDIT/COMPANY', amount: '50000.00', type: 'CREDIT' },
    { date: '2023-01-04', desc: 'UPI/PAY/ZOMATO/456789123', amount: '-500.00', type: 'DEBIT' },
    { date: '2023-01-05', desc: 'UPI/PAY/UBER/789123456', amount: '-300.00', type: 'DEBIT' },
    { date: '2023-01-06', desc: 'UPI/PAY/NETFLIX/111222333', amount: '-999.00', type: 'DEBIT' },
    { date: '2023-01-07', desc: 'UPI/PAY/SPOTIFY/444555666', amount: '-199.00', type: 'DEBIT' }
  ];
  
  transactions.forEach(txn => {
    doc.fontSize(10).text(`${txn.date} | ${txn.desc} | ${txn.amount} | ${txn.type}`);
  });
  
  doc.end();
  
  return new Promise((resolve) => {
    stream.on('finish', () => {
      console.log('✅ Test PDF created: test-statement.pdf');
      resolve();
    });
  });
}

createTestPDF().catch(console.error);
