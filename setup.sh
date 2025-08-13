#!/bin/bash

echo "🚀 Setting up Universal Transaction Parser"
echo "=========================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp env.example .env
    echo "✅ .env file created. Please review and update the configuration if needed."
else
    echo "✅ .env file already exists"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build shared types
echo "🔨 Building shared types..."
cd shared/types
npm install
npm run build
cd ../..

# Start infrastructure services
echo "🐳 Starting infrastructure services..."
npm run docker:up

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Build all services
echo "🔨 Building all services..."
npm run build:all

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "Next steps:"
echo "1. Review the .env file and update configuration if needed"
echo "2. Start all services: npm run dev:all"
echo "3. Access the API documentation: http://localhost:3000/api"
echo "4. Run the test example: node test-example.js"
echo ""
echo "Service URLs:"
echo "- API Gateway: http://localhost:3000"
echo "- User Service: http://localhost:3001"
echo "- Ingestion Service: http://localhost:3002"
echo "- Parser Service: http://localhost:3003"
echo "- Normalization Service: http://localhost:3004"
echo "- RabbitMQ Management: http://localhost:15672"
echo "- MinIO Console: http://localhost:9001"
echo ""
echo "Default credentials:"
echo "- RabbitMQ: admin/admin"
echo "- MinIO: minioadmin/minioadmin"
echo "- PostgreSQL: postgres/postgres"
