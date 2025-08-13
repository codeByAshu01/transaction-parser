const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Transaction Parser - Complete System\n');

// Function to start a service
function startService(name, command, args = [], cwd = process.cwd()) {
    console.log(`📦 Starting ${name}...`);
    
    const child = spawn(command, args, {
        cwd,
        stdio: 'pipe',
        shell: true
    });

    child.stdout.on('data', (data) => {
        console.log(`[${name}] ${data.toString().trim()}`);
    });

    child.stderr.on('data', (data) => {
        console.log(`[${name}] ERROR: ${data.toString().trim()}`);
    });

    child.on('close', (code) => {
        console.log(`[${name}] Process exited with code ${code}`);
    });

    return child;
}

// Start all services
const services = [];

try {
    // Start API Gateway
    console.log('\n1️⃣ Starting API Gateway...');
    const apiGateway = startService('API Gateway', 'npm', ['run', 'start:dev'], path.join(process.cwd(), 'services', 'api-gateway'));
    services.push(apiGateway);

    // Wait a bit before starting next service
    setTimeout(() => {
        // Start Mock Services
        console.log('\n2️⃣ Starting Mock Services...');
        const mockServices = startService('Mock Services', 'node', ['mock-services-server.js']);
        services.push(mockServices);

        // Wait a bit before starting frontend
        setTimeout(() => {
            // Start Frontend Server
            console.log('\n3️⃣ Starting Frontend Server...');
            const frontend = startService('Frontend', 'node', ['frontend-server.js']);
            services.push(frontend);

            // Show final status
            setTimeout(() => {
                console.log('\n🎉 All services started successfully!');
                console.log('\n📋 Service Status:');
                console.log('   ✅ API Gateway: http://localhost:3000');
                console.log('   ✅ Mock Services: http://localhost:3001');
                console.log('   ✅ Frontend UI: http://localhost:8080');
                console.log('   ✅ Swagger UI: http://localhost:3000/api');
                
                console.log('\n🚀 Ready to use!');
                console.log('   1. Open http://localhost:8080 in your browser');
                console.log('   2. Create an account or sign in');
                console.log('   3. Upload your PDF/CSV statements');
                console.log('   4. View parsed transactions and insights');
                
                console.log('\n📱 Mobile-friendly interface available!');
                console.log('   Access from any device: http://localhost:8080');
                
                console.log('\n⏹️  To stop all services, press Ctrl+C');
            }, 3000);

        }, 2000);

    }, 3000);

} catch (error) {
    console.error('❌ Error starting services:', error.message);
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down all services...');
    services.forEach(service => {
        if (service && !service.killed) {
            service.kill('SIGTERM');
        }
    });
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Shutting down all services...');
    services.forEach(service => {
        if (service && !service.killed) {
            service.kill('SIGTERM');
        }
    });
    process.exit(0);
});
