# 🏦 Transaction Parser

A powerful web application for parsing and analyzing bank statements from multiple Indian banks. Upload your statements and get instant insights with beautiful analytics dashboards.

## ✨ Features

- **📊 Multi-Bank Support**: ICICI, HDFC, SBI, Axis, Kotak, Yes Bank, and more
- **📁 Multiple Formats**: PDF, CSV, Excel file support
- **🔐 Secure Authentication**: User registration and login system
- **📈 Real-time Analytics**: Interactive charts and financial insights
- **📱 Mobile Responsive**: Works perfectly on all devices
- **🎯 Smart Categorization**: Automatic transaction categorization
- **💾 PostgreSQL Database**: Robust data persistence
- **🚀 Real-time Processing**: Live upload and processing status

## 🎯 Analytics Dashboard

- **Monthly Trends**: Track your spending patterns over time
- **Weekly Analysis**: Understand weekly financial behavior
- **Category Breakdown**: See how your money is distributed
- **Expense Analysis**: Detailed expense categorization
- **Financial Summary**: Quick overview of your finances

## 🛠️ Tech Stack

### Frontend
- **HTML5/CSS3**: Modern, responsive design
- **JavaScript (ES6+)**: Interactive functionality
- **Chart.js**: Beautiful data visualizations
- **Font Awesome**: Professional icons

### Backend
- **Node.js**: Server-side runtime
- **Express.js**: Web framework
- **PostgreSQL**: Reliable database
- **JWT**: Secure authentication
- **Multer**: File upload handling

### Parsing Engine
- **PDF.js**: PDF text extraction
- **CSV Parser**: CSV file processing
- **Excel Parser**: Excel file support
- **Regex Patterns**: Bank-specific transaction parsing

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
       git clone https://github.com/codeByAshu01/transaction-parser.git
   cd transaction-parser
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up PostgreSQL database**
   ```bash
   # Create database
   createdb transaction_parser
   
   # Or use psql
   psql -c "CREATE DATABASE transaction_parser;"
   ```

4. **Configure environment variables**
   ```bash
   # Create .env file (optional - uses defaults)
   cp .env.example .env
   ```

5. **Start the services**
   ```bash
   # Start backend server
   node mock-services-server.js
   
   # In another terminal, start frontend
   node frontend-server.js
   ```

6. **Access the application**
   - Frontend: http://localhost:8080
   - Backend API: http://localhost:3001

## 📖 Usage

1. **Register/Login**: Create an account or sign in
2. **Upload Statement**: Drag & drop your bank statement
3. **Select Bank**: Choose your bank from the dropdown
4. **Process**: Click upload and wait for processing
5. **View Analytics**: Explore your financial insights
6. **Export Data**: Download your parsed transactions

## 🏦 Supported Banks

- **ICICI Bank**: Full statement parsing
- **HDFC Bank**: Complete transaction extraction
- **State Bank of India (SBI)**: Statement analysis
- **Axis Bank**: Transaction parsing
- **Kotak Mahindra Bank**: Statement processing
- **Yes Bank**: Transaction extraction
- **Punjab National Bank**: Statement parsing
- **Canara Bank**: Transaction analysis
- **Union Bank**: Statement processing
- **Other Banks**: Generic parsing support

## 📊 Sample Data

The application includes sample ICICI bank data with:
- **625 transactions** from September 2024 to March 2025
- **₹28,561,169.96** total transaction volume
- **Multiple categories**: Food, Shopping, Fuel, Other
- **Real transaction patterns** for testing

## 🔧 Configuration

### Environment Variables
```bash
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=transaction_parser
DB_USER=your_username
DB_PASSWORD=your_password

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-for-development

# Server Ports
FRONTEND_PORT=8080
BACKEND_PORT=3001
```

### Database Schema
The application automatically creates the following tables:
- `users`: User accounts and authentication
- `transactions`: Parsed transaction data
- `categories`: Transaction categorization
- `analytics`: Pre-computed analytics data

## 🧪 Testing

Run the test suite:
```bash
# Test complete system
node test-complete-system.js

# Test analytics
node test-analytics.js

# Test file uploads
node test-pdf-upload.js

# Test database
node test-postgres-persistence.js
```

## 📁 Project Structure

```
transaction-parser/
├── frontend/
│   ├── index.html          # Main application UI
│   └── styles/             # CSS stylesheets
├── mock-services-server.js # Backend API server
├── postgres-database.js    # Database operations
├── parsers/                # Bank-specific parsers
│   ├── icici-parser.js
│   ├── hdfc-parser.js
│   └── sbi-parser.js
├── tests/                  # Test files
├── samples/                # Sample bank statements
└── README.md              # This file
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Chart.js** for beautiful data visualizations
- **Font Awesome** for professional icons
- **PostgreSQL** for reliable data storage
- **Node.js community** for excellent tools and libraries

## 📞 Support

If you encounter any issues or have questions:
- Create an issue on GitHub
- Check the test files for examples
- Review the console logs for debugging

## 🎉 Demo

Try the live demo with sample data:
1. Login with any email/password
2. Click "Load Demo Analytics" to see sample ICICI data
3. Explore the interactive charts and insights

---

**Built with ❤️ for better financial management**
