# Architecture Documentation

## System Overview

The Universal Transaction Parser is built using a microservices architecture pattern, designed for scalability, maintainability, and fault tolerance. The system processes financial statements from various banks and formats, extracting transaction data and providing analytics capabilities.

## Architecture Diagram

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Client Apps   │    │   API Gateway   │    │   User Service  │
│   (Web/Mobile)  │───▶│   (Port 3000)   │───▶│   (Port 3001)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │ Ingestion Svc   │
                       │  (Port 3002)    │
                       └─────────────────┘
                                │
                                ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   PostgreSQL    │    │   Parser Svc    │    │ Normalization   │
│   (Port 5432)   │◀───│   (Port 3003)   │───▶│     Svc         │
└─────────────────┘    └─────────────────┘    │  (Port 3004)    │
                                │             └─────────────────┘
                                ▼                       │
                       ┌─────────────────┐              │
                       │   RabbitMQ      │              │
                       │  (Port 5672)    │              │
                       └─────────────────┘              │
                                │                       │
                                ▼                       ▼
                       ┌─────────────────┐    ┌─────────────────┐
                       │     MinIO       │    │     Redis       │
                       │   (Port 9000)   │    │   (Port 6379)   │
                       └─────────────────┘    └─────────────────┘
```

## Service Responsibilities

### 1. API Gateway (Port 3000)
**Primary Responsibilities:**
- Single entry point for all external requests
- Authentication and authorization
- Rate limiting and request throttling
- Request routing to appropriate services
- API documentation (Swagger/OpenAPI)

**Key Components:**
- `AuthModule`: JWT-based authentication
- `StatementsModule`: File upload routing
- `TransactionsModule`: Transaction data retrieval
- `UsersModule`: User profile management

**Technologies:**
- NestJS framework
- Passport.js for authentication
- JWT for token management
- Swagger for API documentation

### 2. User Service (Port 3001)
**Primary Responsibilities:**
- User registration and management
- Password hashing and validation
- User profile operations
- Authentication data storage

**Key Components:**
- `UsersModule`: User CRUD operations
- `User` entity: Database model
- Password hashing with bcrypt

**Technologies:**
- NestJS framework
- TypeORM for database operations
- PostgreSQL for data storage
- bcrypt for password hashing

### 3. Ingestion Service (Port 3002)
**Primary Responsibilities:**
- File upload handling and validation
- File storage in object storage
- Job creation and queuing
- Processing status tracking

**Key Components:**
- `StatementsModule`: File upload processing
- `Job` entity: Processing job tracking
- S3/MinIO integration for file storage
- RabbitMQ integration for job queuing

**Technologies:**
- NestJS framework
- AWS SDK for S3/MinIO
- RabbitMQ for message queuing
- Multer for file upload handling

### 4. Parser Service (Port 3003)
**Primary Responsibilities:**
- Document parsing (PDF, Excel, CSV)
- Bank-specific parsing logic
- Transaction data extraction
- Plugin-based architecture

**Key Components:**
- `ParserModule`: Core parsing logic
- `ParserPluginsService`: Plugin management
- Bank-specific parser plugins
- File format handling

**Technologies:**
- NestJS framework
- pdf-parse for PDF processing
- xlsx for Excel processing
- csv-parser for CSV processing
- Plugin architecture for extensibility

### 5. Normalization Service (Port 3004)
**Primary Responsibilities:**
- Data cleaning and normalization
- Transaction categorization
- Data storage in PostgreSQL
- Analytics data preparation

**Key Components:**
- `NormalizationModule`: Data processing
- `TransactionsModule`: Data storage
- `Account` and `Transaction` entities
- Categorization logic

**Technologies:**
- NestJS framework
- TypeORM for database operations
- PostgreSQL for data storage
- Data cleaning algorithms

## Infrastructure Components

### Database (PostgreSQL)
**Schema Design:**
- `users`: User account information
- `accounts`: Bank account details
- `transactions`: Parsed transaction data
- `jobs`: Processing job tracking

**Key Features:**
- UUID primary keys for scalability
- Proper indexing for performance
- Foreign key relationships
- Transaction support

### Message Queue (RabbitMQ)
**Queues:**
- `parse_jobs`: Jobs for document parsing
- `parsed_data`: Parsed transaction data

**Features:**
- Durable queues for reliability
- Message acknowledgment
- Dead letter queues for error handling
- Management interface for monitoring

### Object Storage (MinIO)
**Buckets:**
- `transaction-parser`: Main storage bucket
- Organized by user and date

**Features:**
- S3-compatible API
- File versioning
- Access control
- Web console for management

### Caching (Redis)
**Use Cases:**
- Session storage
- API response caching
- Rate limiting counters
- Temporary data storage

## Data Flow

### 1. File Upload Flow
```
Client → API Gateway → Ingestion Service → MinIO → RabbitMQ → Parser Service
```

1. Client uploads file to API Gateway
2. API Gateway forwards to Ingestion Service
3. Ingestion Service stores file in MinIO
4. Job message sent to RabbitMQ
5. Parser Service processes the job

### 2. Parsing Flow
```
Parser Service → MinIO → Parse File → RabbitMQ → Normalization Service → PostgreSQL
```

1. Parser Service receives job from RabbitMQ
2. Downloads file from MinIO
3. Parses document using appropriate plugin
4. Sends parsed data to RabbitMQ
5. Normalization Service processes and stores data

### 3. Data Retrieval Flow
```
Client → API Gateway → Normalization Service → PostgreSQL → Client
```

1. Client requests transaction data
2. API Gateway authenticates request
3. Normalization Service queries PostgreSQL
4. Data returned to client

## Security Architecture

### Authentication
- JWT-based authentication
- Token expiration and refresh
- Secure password hashing
- Role-based access control

### Authorization
- Service-to-service authentication
- API key validation
- Rate limiting per user
- Input validation and sanitization

### Data Protection
- Encrypted data transmission (HTTPS)
- Secure file storage
- Database connection encryption
- Environment variable protection

## Scalability Considerations

### Horizontal Scaling
- Stateless services for easy scaling
- Load balancer support
- Database connection pooling
- Message queue for decoupling

### Performance Optimization
- Database indexing strategy
- Caching layers
- Async processing
- Connection pooling

### Monitoring and Observability
- Health check endpoints
- Structured logging
- Metrics collection
- Error tracking

## Deployment Architecture

### Development Environment
- Docker Compose for local development
- Hot reloading for services
- Shared volumes for development
- Local database and services

### Production Environment
- Kubernetes deployment
- Container orchestration
- Service mesh for communication
- Monitoring and logging stack

## Error Handling Strategy

### Service Level
- Proper HTTP status codes
- Detailed error messages
- Retry mechanisms
- Circuit breaker pattern

### System Level
- Dead letter queues
- Error logging and monitoring
- Graceful degradation
- Data consistency checks

## Future Enhancements

### Planned Improvements
- Service mesh implementation
- Advanced monitoring and tracing
- Machine learning integration
- Real-time analytics
- Mobile application support

### Scalability Enhancements
- Database sharding
- Microservice decomposition
- Event sourcing
- CQRS pattern implementation
