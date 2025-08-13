import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Account } from './entities/account.entity';
import { Transaction } from './entities/transaction.entity';
import { GetTransactionsRequest, GetTransactionsResponse } from '@transaction-parser/shared-types';
import { NormalizationService } from '../normalization/normalization.service';

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(
    @InjectRepository(Account)
    private accountsRepository: Repository<Account>,
    @InjectRepository(Transaction)
    private transactionsRepository: Repository<Transaction>,
    private normalizationService: NormalizationService,
  ) {}

  async getTransactions(
    userId: string,
    query: GetTransactionsRequest,
  ): Promise<GetTransactionsResponse> {
    const queryBuilder = this.transactionsRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.account', 'account')
      .where('account.user_id = :userId', { userId });

    // Apply filters
    if (query.startDate) {
      queryBuilder.andWhere('transaction.transaction_date >= :startDate', {
        startDate: query.startDate,
      });
    }

    if (query.endDate) {
      queryBuilder.andWhere('transaction.transaction_date <= :endDate', {
        endDate: query.endDate,
      });
    }

    if (query.accountId) {
      queryBuilder.andWhere('transaction.account_id = :accountId', {
        accountId: query.accountId,
      });
    }

    if (query.category) {
      queryBuilder.andWhere('transaction.category = :category', {
        category: query.category,
      });
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    const limit = query.limit || 50;
    const offset = query.offset || 0;
    queryBuilder.limit(limit).offset(offset);

    // Order by date descending
    queryBuilder.orderBy('transaction.transaction_date', 'DESC');

    const transactions = await queryBuilder.getMany();

    return {
      transactions,
      total,
      limit,
      offset,
    };
  }

  async saveParsedData(
    userId: string,
    parsedData: any[],
    accountInfo: any,
  ): Promise<void> {
    try {
      // Find or create account
      let account = await this.accountsRepository.findOne({
        where: {
          user_id: userId,
          institution: accountInfo.institution,
          account_name: accountInfo.accountName,
        },
      });

      if (!account) {
        account = this.accountsRepository.create({
          user_id: userId,
          account_name: accountInfo.accountName,
          institution: accountInfo.institution,
          account_type: accountInfo.accountType,
          account_number_masked: accountInfo.accountNumberMasked,
        });
        account = await this.accountsRepository.save(account);
      }

      // Process and save transactions
      for (const parsedTransaction of parsedData) {
        const normalizedTransaction = this.normalizationService.normalizeTransaction(
          parsedTransaction,
        );

        const transaction = this.transactionsRepository.create({
          account_id: account.account_id,
          transaction_date: normalizedTransaction.transactionDate,
          description_raw: normalizedTransaction.description,
          description_clean: normalizedTransaction.descriptionClean,
          amount: normalizedTransaction.amount,
          transaction_type: normalizedTransaction.transactionType,
          category: normalizedTransaction.category,
          is_upi: normalizedTransaction.isUpi,
        });

        await this.transactionsRepository.save(transaction);
      }

      this.logger.log(`Saved ${parsedData.length} transactions for user ${userId}`);
    } catch (error) {
      this.logger.error(`Error saving parsed data for user ${userId}:`, error);
      throw error;
    }
  }
}
