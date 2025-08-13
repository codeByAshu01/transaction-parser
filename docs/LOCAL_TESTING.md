# Local API Testing Guide

This guide will help you test the Transaction Parser API locally using Swagger UI.

## Prerequisites

1. **Docker Desktop** - For running infrastructure services
2. **Node.js 18+** - For running the microservices
3. **npm** - For package management

## Quick Start

### 1. Start Infrastructure Services

```bash
# Start Docker Desktop first, then run:
docker-compose up -d postgres rabbitmq minio redis
```

### 2. Start API Gateway

```bash
cd services/api-gateway
npm install
npm run start:dev
```

The API Gateway will be available at:
- **API**: http://localhost:3000/v1
- **Swagger UI**: http://localhost:3000/api

### 3. Test with Swagger UI

1. Open http://localhost:3000/api in your browser
2. You'll see the Swagger documentation with all available endpoints

## API Endpoints to Test

### Authentication

#### 1. Register User
- **Endpoint**: `POST /v1/auth/register`
- **Body**:
```json
{
  "email": "test@example.com",
  "password": "password123"
}
```

#### 2. Login User
- **Endpoint**: `POST /v1/auth/login`
- **Body**:
```json
{
  "email": "test@example.com",
  "password": "password123"
}
```
- **Response**: Returns JWT token for authentication

### Statement Processing

#### 3. Upload Statement
- **Endpoint**: `POST /v1/statements/upload`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Body**: `multipart/form-data`
  - `statement`: PDF/Excel/CSV file
  - `password`: (optional) PDF password

#### 4. Check Job Status
- **Endpoint**: `GET /v1/statements/jobs/{jobId}`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`

### Transaction Retrieval

#### 5. Get Transactions
- **Endpoint**: `GET /v1/transactions`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Query Parameters**:
  - `startDate`: YYYY-MM-DD
  - `endDate`: YYYY-MM-DD

## Testing Different File Types

### CSV Statement Example
```csv
Date,Description,Amount,Type
2023-01-01,UPI/PAY/AMAZON/123456789,-1500.00,DEBIT
2023-01-02,UPI/PAY/FLIPKART/987654321,-2500.00,DEBIT
2023-01-03,SALARY CREDIT,50000.00,CREDIT
```

### Excel Statement Example
Create an Excel file with columns:
- Date
- Description
- Amount
- Type

### PDF Statement Example
Upload any PDF bank statement (encrypted or unencrypted)

## Testing Workflow

1. **Register/Login**: Get JWT token
2. **Upload Statement**: Upload a financial statement file
3. **Check Status**: Monitor job processing status
4. **Retrieve Transactions**: Get parsed and normalized transactions

## Troubleshooting

### Common Issues

1. **Docker not running**
   ```bash
   # Start Docker Desktop manually
   # Then run:
   docker-compose up -d
   ```

2. **Port conflicts**
   ```bash
   # Check what's using port 3000
   lsof -i :3000
   # Kill the process if needed
   kill -9 <PID>
   ```

3. **Database connection issues**
   ```bash
   # Restart PostgreSQL
   docker-compose restart postgres
   ```

4. **Service not starting**
   ```bash
   # Check logs
   cd services/api-gateway
   npm run start:dev
   # Look for compilation errors
   ```

### Health Checks

```bash
# Check if services are running
curl http://localhost:3000/api

# Check database
docker-compose exec postgres psql -U postgres -d transaction_parser -c "SELECT 1;"

# Check RabbitMQ
curl -u admin:admin http://localhost:15672/api/overview
```

## Sample Test Data

### Test User
```json
{
  "email": "test@example.com",
  "password": "password123"
}
```

### Sample Transactions
After processing, you should see transactions like:
```json
{
  "transactions": [
    {
      "transaction_id": "123e4567-e89b-12d3-a456-426614174000",
      "description_raw": "UPI/PAY/AMAZON/123456789",
      "description_clean": "Amazon",
      "amount": 1500.00,
      "transaction_type": "DEBIT",
      "category": "Shopping",
      "is_upi": true
    }
  ]
}
```

## Next Steps

1. **Test with real bank statements** from different banks
2. **Verify parsing accuracy** for different formats
3. **Test error handling** with invalid files
4. **Performance testing** with large files
5. **Integration testing** with other services

## Support

If you encounter issues:
1. Check the service logs
2. Verify all infrastructure services are running
3. Ensure proper environment variables are set
4. Check the troubleshooting section above
