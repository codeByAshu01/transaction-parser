import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

import { GetTransactionsRequest, GetTransactionsResponse } from '@transaction-parser/shared-types';

@Injectable()
export class TransactionsService {
  private readonly normalizationServiceUrl: string;

  constructor(private configService: ConfigService) {
    this.normalizationServiceUrl = this.configService.get('NORMALIZATION_SERVICE_URL', 'http://localhost:3004');
  }

  async getTransactions(
    userId: string,
    query: GetTransactionsRequest,
  ): Promise<GetTransactionsResponse> {
    try {
      const response = await axios.get(`${this.normalizationServiceUrl}/transactions`, {
        params: { userId, ...query },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
}
