// Database entity types
export interface User {
  user_id: string;
  email: string;
  password_hash: string;
  created_at: Date;
}

export interface Account {
  account_id: string;
  user_id: string;
  account_name: string;
  institution: string;
  account_type: string;
  account_number_masked?: string;
  created_at: Date;
}

export interface Transaction {
  transaction_id: string;
  account_id: string;
  transaction_date: Date;
  description_raw: string;
  description_clean?: string;
  amount: number;
  transaction_type: 'DEBIT' | 'CREDIT';
  category?: string;
  is_upi: boolean;
  created_at: Date;
}

export interface Job {
  job_id: string;
  user_id: string;
  status: JobStatus;
  file_key: string;
  original_filename: string;
  error_message?: string;
  created_at: Date;
  updated_at: Date;
}

// Job status enum
export type JobStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

// API request/response types
export interface UploadStatementRequest {
  statement: Express.Multer.File;
  password?: string;
}

export interface UploadStatementResponse {
  jobId: string;
  status: JobStatus;
}

export interface GetTransactionsRequest {
  startDate?: string;
  endDate?: string;
  accountId?: string;
  category?: string;
  limit?: number;
  offset?: number;
}

export interface GetTransactionsResponse {
  transactions: Transaction[];
  total: number;
  limit: number;
  offset: number;
}

export interface GetJobStatusResponse {
  jobId: string;
  status: JobStatus;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Authentication types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: Omit<User, 'password_hash'>;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface RegisterResponse {
  user: Omit<User, 'password_hash'>;
}

// Message queue types
export interface ParseJobMessage {
  jobId: string;
  userId: string;
  fileKey: string;
  originalFilename: string;
  password?: string;
}

export interface ParsedDataMessage {
  jobId: string;
  userId: string;
  parsedData: ParsedTransactionData[];
  accountInfo: AccountInfo;
}

// Parsing types
export interface ParsedTransactionData {
  transactionDate: Date;
  description: string;
  amount: number;
  transactionType: 'DEBIT' | 'CREDIT';
  isUpi: boolean;
}

export interface AccountInfo {
  accountName: string;
  institution: string;
  accountType: string;
  accountNumberMasked?: string;
}

// Parser plugin types
export interface ParserPlugin {
  name: string;
  supportedFormats: string[];
  supportedBanks: string[];
  parse(fileBuffer: Buffer, password?: string): Promise<{
    transactions: ParsedTransactionData[];
    accountInfo: AccountInfo;
  }>;
}

// Error types
export interface ApiError {
  code: string;
  message: string;
  details?: any;
}

// Configuration types
export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

export interface RabbitMQConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  vhost: string;
}

export interface ObjectStorageConfig {
  endpoint: string;
  accessKey: string;
  secretKey: string;
  bucket: string;
  region: string;
}

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db: number;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
  refreshExpiresIn: string;
}
