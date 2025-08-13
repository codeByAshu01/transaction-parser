# Testing Documentation

## Current Status

**Test Coverage: 0%** - No test files have been implemented yet.

## Test Infrastructure

The project has Jest testing infrastructure configured for all services, but no actual test files exist.

### Configured Test Commands
```bash
npm run test          # Run unit tests
npm run test:watch    # Run tests in watch mode
npm run test:cov      # Run tests with coverage report
npm run test:e2e      # Run end-to-end tests
npm run test:debug    # Run tests in debug mode
```

## Required Test Implementation

### 1. Unit Tests

#### API Gateway Service
```typescript
// services/api-gateway/src/auth/auth.service.spec.ts
// services/api-gateway/src/statements/statements.service.spec.ts
// services/api-gateway/src/transactions/transactions.service.spec.ts
// services/api-gateway/src/users/users.service.spec.ts
```

#### User Service
```typescript
// services/user/src/users/users.service.spec.ts
// services/user/src/users/users.controller.spec.ts
```

#### Ingestion Service
```typescript
// services/ingestion/src/statements/statements.service.spec.ts
// services/ingestion/src/statements/statements.controller.spec.ts
```

#### Parser Service
```typescript
// services/parser/src/parser/parser.service.spec.ts
// services/parser/src/parser/parser-plugins.service.spec.ts
// services/parser/src/parser/parser.controller.spec.ts
```

#### Normalization Service
```typescript
// services/normalization/src/normalization/normalization.service.spec.ts
// services/normalization/src/transactions/transactions.service.spec.ts
// services/normalization/src/transactions/transactions.controller.spec.ts
```

### 2. Integration Tests

#### Database Integration
```typescript
// services/user/test/users.integration.spec.ts
// services/normalization/test/transactions.integration.spec.ts
// services/ingestion/test/jobs.integration.spec.ts
```

#### Message Queue Integration
```typescript
// services/ingestion/test/rabbitmq.integration.spec.ts
// services/parser/test/rabbitmq.integration.spec.ts
// services/normalization/test/rabbitmq.integration.spec.ts
```

#### Object Storage Integration
```typescript
// services/ingestion/test/s3.integration.spec.ts
// services/parser/test/s3.integration.spec.ts
```

### 3. End-to-End Tests

#### Complete Workflows
```typescript
// test/e2e/user-registration.spec.ts
// test/e2e/file-upload-workflow.spec.ts
// test/e2e/transaction-parsing.spec.ts
// test/e2e/data-retrieval.spec.ts
```

### 4. Contract Tests

#### Parser Plugin Tests
```typescript
// test/contracts/hdfc-parser.spec.ts
// test/contracts/icici-parser.spec.ts
// test/contracts/sbi-parser.spec.ts
// test/contracts/generic-parser.spec.ts
```

## Test Data Requirements

### Sample Files
```
test/fixtures/
├── statements/
│   ├── hdfc-statement.pdf
│   ├── icici-statement.xlsx
│   ├── sbi-statement.csv
│   └── generic-statement.pdf
├── expected-outputs/
│   ├── hdfc-parsed.json
│   ├── icici-parsed.json
│   ├── sbi-parsed.json
│   └── generic-parsed.json
└── test-users.json
```

## Coverage Targets

### Unit Tests: 90%+
- Service methods
- Controller endpoints
- Utility functions
- Entity validation

### Integration Tests: 80%+
- Database operations
- Message queue operations
- File storage operations
- Service communication

### E2E Tests: 70%+
- Complete user workflows
- API endpoint testing
- Error scenarios

## Test Environment Setup

### Docker Compose for Testing
```yaml
# docker-compose.test.yml
version: '3.8'
services:
  postgres-test:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: transaction_parser_test
      POSTGRES_USER: test
      POSTGRES_PASSWORD: test
    ports:
      - "5433:5432"

  rabbitmq-test:
    image: rabbitmq:3-management-alpine
    environment:
      RABBITMQ_DEFAULT_USER: test
      RABBITMQ_DEFAULT_PASS: test
    ports:
      - "5673:5672"

  minio-test:
    image: minio/minio:latest
    environment:
      MINIO_ROOT_USER: test
      MINIO_ROOT_PASSWORD: test
    ports:
      - "9002:9000"
```

### Jest Configuration
```javascript
// jest.config.js
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: [
    '**/*.(t|j)s',
    '!**/*.module.ts',
    '!**/index.ts',
    '!**/*.entity.ts',
  ],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
};
```

## Testing Best Practices

### 1. Test Structure
```typescript
describe('ServiceName', () => {
  let service: ServiceName;
  let mockRepository: jest.Mocked<Repository>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ServiceName,
        {
          provide: getRepositoryToken(Entity),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<ServiceName>(ServiceName);
  });

  describe('methodName', () => {
    it('should do something', async () => {
      // Arrange
      // Act
      // Assert
    });
  });
});
```

### 2. Mocking Strategy
- Mock external dependencies
- Use real database for integration tests
- Mock message queue for unit tests
- Use test fixtures for consistent data

### 3. Test Data Management
- Use factories for test data creation
- Clean up test data after each test
- Use transactions for database tests
- Separate test databases

## Implementation Priority

### Phase 1: Core Unit Tests
1. User Service tests
2. Authentication tests
3. Basic service method tests

### Phase 2: Integration Tests
1. Database integration tests
2. Message queue tests
3. File upload tests

### Phase 3: E2E Tests
1. Complete user workflows
2. API endpoint testing
3. Error scenario testing

### Phase 4: Contract Tests
1. Parser plugin accuracy tests
2. Data format validation
3. Performance benchmarks

## Running Tests

### Development
```bash
# Run all tests
npm run test

# Run tests with coverage
npm run test:cov

# Run tests in watch mode
npm run test:watch

# Run specific service tests
cd services/api-gateway && npm run test
```

### CI/CD Pipeline
```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test:cov
      - run: npm run test:e2e
```

## Monitoring Test Quality

### Coverage Reports
- Generate coverage reports for each service
- Set minimum coverage thresholds
- Track coverage trends over time

### Test Performance
- Monitor test execution time
- Optimize slow tests
- Parallel test execution

### Test Reliability
- Flaky test detection
- Test retry mechanisms
- Environment consistency checks
