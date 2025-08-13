import { ApiProperty } from '@nestjs/swagger';
import { GetTransactionsResponse, Transaction } from '@transaction-parser/shared-types';

export class GetTransactionsResponseDto implements GetTransactionsResponse {
  @ApiProperty({ example: [
    {
      transaction_id: '123e4567-e89b-12d3-a456-426614174000',
      account_id: '123e4567-e89b-12d3-a456-426614174001',
      transaction_date: new Date('2023-01-01'),
      description_raw: 'UPI/PAY/AMAZON/123456789',
      description_clean: 'Amazon',
      amount: 1500.00,
      transaction_type: 'DEBIT',
      category: 'Shopping',
      is_upi: true,
      created_at: new Date()
    }
  ], description: 'Array of transactions' })
  transactions: Transaction[];

  @ApiProperty({ example: 100, description: 'Total number of transactions' })
  total: number;

  @ApiProperty({ example: 20, description: 'Number of transactions per page' })
  limit: number;

  @ApiProperty({ example: 0, description: 'Number of transactions to skip' })
  offset: number;
}
