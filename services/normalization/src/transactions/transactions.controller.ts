import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { TransactionsService } from './transactions.service';
import { GetTransactionsRequest, GetTransactionsResponse } from '@transaction-parser/shared-types';

@ApiTags('Transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  @ApiOperation({ summary: 'Retrieve parsed transactions' })
  @ApiResponse({ status: 200, description: 'Transactions retrieved successfully', type: GetTransactionsResponse })
  async getTransactions(
    @Query('userId') userId: string,
    @Query() query: GetTransactionsRequest,
  ): Promise<GetTransactionsResponse> {
    return this.transactionsService.getTransactions(userId, query);
  }
}
