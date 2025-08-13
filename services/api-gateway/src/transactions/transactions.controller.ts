import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { TransactionsService } from './transactions.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetTransactionsRequest, GetTransactionsResponse } from '@transaction-parser/shared-types';
import { GetTransactionsResponseDto } from './dto/transactions.dto';

@ApiTags('Transactions')
@Controller('transactions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  @ApiOperation({ summary: 'Retrieve parsed transactions' })
  @ApiResponse({ status: 200, description: 'Transactions retrieved successfully', type: GetTransactionsResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getTransactions(
    @Query() query: GetTransactionsRequest,
    @Request() req: any,
  ): Promise<GetTransactionsResponse> {
    return this.transactionsService.getTransactions(req.user.userId, query);
  }
}
