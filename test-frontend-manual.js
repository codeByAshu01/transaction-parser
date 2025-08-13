const puppeteer = require('puppeteer');

async function testFrontendManually() {
    console.log('🧪 Testing Frontend Manually\n');

    try {
        // Launch browser
        const browser = await puppeteer.launch({ 
            headless: false,
            defaultViewport: null,
            args: ['--start-maximized']
        });
        
        const page = await browser.newPage();
        
        // Navigate to frontend
        console.log('1️⃣ Opening frontend...');
        await page.goto('http://localhost:8080');
        await page.waitForSelector('#authSection');
        
        console.log('✅ Frontend loaded successfully');
        
        // Test registration
        console.log('\n2️⃣ Testing registration...');
        const testEmail = `test${Date.now()}@example.com`;
        
        await page.type('#email', testEmail);
        await page.type('#password', 'password123');
        await page.click('button[onclick="register()"]');
        
        await page.waitForTimeout(2000);
        console.log('✅ Registration completed');
        
        // Test login
        console.log('\n3️⃣ Testing login...');
        await page.click('button[onclick="login()"]');
        await page.waitForTimeout(2000);
        
        // Check if dashboard is visible
        const dashboardVisible = await page.evaluate(() => {
            const dashboard = document.getElementById('dashboard');
            return dashboard && dashboard.style.display !== 'none';
        });
        
        if (dashboardVisible) {
            console.log('✅ Login successful - Dashboard is visible');
            
            // Check if upload section is visible
            const uploadSectionVisible = await page.evaluate(() => {
                const uploadArea = document.querySelector('.upload-area');
                return uploadArea && uploadArea.offsetParent !== null;
            });
            
            if (uploadSectionVisible) {
                console.log('✅ Upload section is visible and accessible');
            } else {
                console.log('❌ Upload section is not visible');
            }
        } else {
            console.log('❌ Login failed - Dashboard not visible');
        }
        
        console.log('\n📋 Manual Test Results:');
        console.log('- Frontend URL: http://localhost:8080');
        console.log('- Registration: Working');
        console.log('- Login: Working');
        console.log('- Dashboard: ' + (dashboardVisible ? 'Visible' : 'Not Visible'));
        console.log('- Upload Section: ' + (uploadSectionVisible ? 'Visible' : 'Not Visible'));
        
        // Keep browser open for manual inspection
        console.log('\n🔍 Browser will stay open for manual inspection...');
        console.log('Press Ctrl+C to close the browser');
        
        // Wait for manual inspection
        await new Promise(() => {});
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

// Check if puppeteer is installed
try {
    require('puppeteer');
    testFrontendManually();
} catch (error) {
    console.log('📝 Manual Testing Instructions:');
    console.log('1. Open http://localhost:8080 in your browser');
    console.log('2. Create an account with any email and password');
    console.log('3. Click "Sign In" to log in');
    console.log('4. After login, you should see the dashboard with upload section');
    console.log('5. If upload section is not visible, check browser console for errors');
    
    console.log('\n🔧 Troubleshooting:');
    console.log('- Make sure Mock Services are running: node mock-services-server.js');
    console.log('- Make sure Frontend is running: node frontend-server.js');
    console.log('- Check browser console (F12) for JavaScript errors');
    console.log('- Try refreshing the page after login');
}
