const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 8080;

// Enable CORS for all routes
app.use(cors());

// Serve static files from the frontend directory
app.use(express.static(path.join(__dirname, 'frontend')));

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        service: 'Frontend Server',
        timestamp: new Date().toISOString()
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Frontend Server running on http://localhost:${PORT}`);
    console.log(`📱 Mobile-friendly Transaction Parser UI`);
    console.log(`🔗 Open your browser and go to: http://localhost:${PORT}`);
    console.log(`📋 Features:`);
    console.log(`   - User registration and authentication`);
    console.log(`   - Drag & drop file upload`);
    console.log(`   - Real-time processing status`);
    console.log(`   - Transaction categorization`);
    console.log(`   - Financial summary`);
    console.log(`   - Mobile responsive design`);
});
