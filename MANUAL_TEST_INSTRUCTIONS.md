# Manual Test Instructions for Transaction Type and Bank Selection Feature

## 🎯 Overview
The Transaction Parser now includes a new feature that allows users to specify the type of transaction (Bank or Credit Card) and select the specific bank/institution when uploading statements. This improves parsing accuracy and provides better user experience.

## 🧪 Test Steps

### 1. Access the Frontend
- Open your browser and navigate to: `http://localhost:8080`
- You should see the Transaction Parser login page

### 2. Login/Register
- Create a new account or sign in with existing credentials
- After successful login, you should see the main dashboard

### 3. Test Transaction Type Dropdown
- In the "Upload Statement" section, look for the **"Transaction Type"** dropdown
- Click on the dropdown and verify you see these options:
  - `Select transaction type...` (default)
  - `Bank Statement`
  - `Credit Card Statement`

### 4. Test Bank Selection Dropdown
- Initially, the **"Bank/Institution"** dropdown should be hidden
- Select "Bank Statement" from the Transaction Type dropdown
- Verify that the Bank/Institution dropdown now appears
- Click on the Bank dropdown and verify you see these options:
  - `Select bank...` (default)
  - `ICICI Bank`
  - `HDFC Bank`
  - `State Bank of India`
  - `Axis Bank`
  - `Kotak Mahindra Bank`
  - `Yes Bank`
  - `Punjab National Bank`
  - `Canara Bank`
  - `Union Bank`
  - `Other Bank`

### 5. Test Credit Card Selection
- Change the Transaction Type to "Credit Card Statement"
- Verify that the Bank/Institution dropdown remains visible
- The same bank options should be available for credit cards

### 6. Test Validation
- Clear both dropdowns (select the default "Select..." options)
- Try to click the "Upload & Process" button without selecting a file
- You should see validation messages:
  - "Please select transaction type (Bank or Credit Card)"
  - "Please select the bank/institution"

### 7. Test Complete Workflow
- Select "Bank Statement" as Transaction Type
- Select "ICICI Bank" as Bank/Institution
- Upload a PDF or CSV file
- Verify that the processing shows bank-specific information:
  - Job status should mention "Processing bank statement from icici..."
  - Logs should show "Parsing icici bank statement with X lines"
  - Extracted transactions should have ICICI-specific descriptions

## ✅ Expected Results

### UI Elements
- ✅ Transaction Type dropdown with Bank/Credit Card options
- ✅ Bank/Institution dropdown with 10+ bank options
- ✅ Bank dropdown shows/hides based on transaction type selection
- ✅ Validation messages for required fields

### Backend Processing
- ✅ Server logs show bank and transaction type information
- ✅ Bank-specific parsing patterns are applied
- ✅ Transaction descriptions include bank prefixes
- ✅ Job status messages include bank and transaction type

### Database Storage
- ✅ Transactions are stored with bank-specific descriptions
- ✅ All transactions include the selected bank information
- ✅ Parsing accuracy improves with bank-specific patterns

## 🐛 Known Issues
- The automated test script may have issues with multipart form data
- Manual testing through the UI is the most reliable method

## 📝 Test Notes
- The feature works best with real bank statements
- Different banks may have different parsing patterns
- Credit card statements may have different formats than bank statements
- The system falls back to generic parsing if bank-specific patterns don't match

## 🎉 Success Criteria
- [ ] Transaction Type dropdown appears and functions correctly
- [ ] Bank selection dropdown appears after selecting transaction type
- [ ] Validation prevents upload without required selections
- [ ] Upload processing shows bank-specific information
- [ ] Parsed transactions include bank information
- [ ] UI is responsive and user-friendly

## 🔗 Related Files
- `frontend/index.html` - UI implementation
- `mock-services-server.js` - Backend processing
- `test-transaction-type-feature.js` - Automated test script
- `test-ui-features.js` - UI test script (requires puppeteer)

## 📞 Support
If you encounter any issues during testing, please:
1. Check that both frontend (port 8080) and mock services (port 3001) are running
2. Verify the browser console for any JavaScript errors
3. Check the mock services console for backend errors
4. Ensure you have a valid PDF or CSV file for testing
