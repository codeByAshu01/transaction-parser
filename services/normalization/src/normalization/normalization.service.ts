import { Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';

import { ParsedDataMessage, ParsedTransactionData } from '@transaction-parser/shared-types';
import { TransactionsService } from '../transactions/transactions.service';

@Injectable()
export class NormalizationService {
  private readonly logger = new Logger(NormalizationService.name);

  constructor(
    @Inject('RABBITMQ_SERVICE') private readonly rabbitmqClient: ClientProxy,
    private transactionsService: TransactionsService,
  ) {}

  async processParsedData(parsedDataMessage: ParsedDataMessage): Promise<void> {
    try {
      this.logger.log(`Processing parsed data for job: ${parsedDataMessage.jobId}`);

      // Save normalized data to database
      await this.transactionsService.saveParsedData(
        parsedDataMessage.userId,
        parsedDataMessage.parsedData,
        parsedDataMessage.accountInfo,
      );

      this.logger.log(`Successfully processed parsed data for job: ${parsedDataMessage.jobId}`);
    } catch (error) {
      this.logger.error(`Error processing parsed data for job ${parsedDataMessage.jobId}:`, error);
      throw error;
    }
  }

  normalizeTransaction(parsedTransaction: ParsedTransactionData): {
    transactionDate: Date;
    description: string;
    descriptionClean: string;
    amount: number;
    transactionType: 'DEBIT' | 'CREDIT';
    category: string;
    isUpi: boolean;
  } {
    return {
      transactionDate: parsedTransaction.transactionDate,
      description: parsedTransaction.description,
      descriptionClean: this.cleanDescription(parsedTransaction.description),
      amount: parsedTransaction.amount,
      transactionType: parsedTransaction.transactionType,
      category: this.categorizeTransaction(parsedTransaction.description),
      isUpi: parsedTransaction.isUpi,
    };
  }

  private cleanDescription(description: string): string {
    // Remove common prefixes and suffixes
    let cleaned = description
      .replace(/^UPI\//, '')
      .replace(/^PAY\//, '')
      .replace(/^IMPS\//, '')
      .replace(/^NEFT\//, '')
      .replace(/^RTGS\//, '')
      .replace(/^CHEQUE\//, '')
      .replace(/^CASH\//, '')
      .replace(/^ATM\//, '')
      .replace(/^POS\//, '')
      .replace(/^ONLINE\//, '')
      .replace(/^MOBILE\//, '')
      .replace(/^INTERNET\//, '')
      .replace(/^BANKING\//, '')
      .replace(/^TRANSFER\//, '')
      .replace(/^PAYMENT\//, '')
      .replace(/^WITHDRAWAL\//, '')
      .replace(/^DEPOSIT\//, '')
      .replace(/^CREDIT\//, '')
      .replace(/^DEBIT\//, '');

    // Remove transaction IDs and reference numbers
    cleaned = cleaned.replace(/\b[A-Z0-9]{10,}\b/g, '');

    // Remove amounts
    cleaned = cleaned.replace(/\b\d+\.\d{2}\b/g, '');

    // Remove dates
    cleaned = cleaned.replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, '');
    cleaned = cleaned.replace(/\b\d{1,2}-\d{1,2}-\d{2,4}\b/g, '');

    // Remove extra whitespace
    cleaned = cleaned.replace(/\s+/g, ' ').trim();

    return cleaned;
  }

  private categorizeTransaction(description: string): string {
    const desc = description.toLowerCase();

    // Fuel
    if (desc.includes('iocl') || desc.includes('hpcl') || desc.includes('bpcl') || desc.includes('shell')) {
      return 'Fuel';
    }

    // Food & Dining
    if (desc.includes('swiggy') || desc.includes('zomato') || desc.includes('dominos') || desc.includes('pizza')) {
      return 'Food & Dining';
    }

    // Shopping
    if (desc.includes('amazon') || desc.includes('flipkart') || desc.includes('myntra') || desc.includes('ajio')) {
      return 'Shopping';
    }

    // Transportation
    if (desc.includes('uber') || desc.includes('ola') || desc.includes('metro') || desc.includes('bus')) {
      return 'Transportation';
    }

    // Entertainment
    if (desc.includes('netflix') || desc.includes('prime') || desc.includes('hotstar') || desc.includes('movie')) {
      return 'Entertainment';
    }

    // Utilities
    if (desc.includes('electricity') || desc.includes('water') || desc.includes('gas') || desc.includes('internet')) {
      return 'Utilities';
    }

    // Healthcare
    if (desc.includes('hospital') || desc.includes('pharmacy') || desc.includes('medical') || desc.includes('doctor')) {
      return 'Healthcare';
    }

    // Education
    if (desc.includes('school') || desc.includes('college') || desc.includes('university') || desc.includes('course')) {
      return 'Education';
    }

    // Banking
    if (desc.includes('atm') || desc.includes('withdrawal') || desc.includes('deposit') || desc.includes('transfer')) {
      return 'Banking';
    }

    // Default category
    return 'Other';
  }
}
