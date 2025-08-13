import { Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as AWS from 'aws-sdk';
import * as pdfParse from 'pdf-parse';
import * as ExcelJS from 'exceljs';
import * as csvParser from 'csv-parser';

import { ParseJobMessage, ParsedDataMessage, ParsedTransactionData, AccountInfo, ParserPlugin } from '@transaction-parser/shared-types';
import { ParserPluginsService } from './parser-plugins.service';

@Injectable()
export class ParserService {
  private readonly logger = new Logger(ParserService.name);
  private s3Client: AWS.S3;

  constructor(
    @Inject('RABBITMQ_SERVICE') private readonly rabbitmqClient: ClientProxy,
    private configService: ConfigService,
    private parserPluginsService: ParserPluginsService,
  ) {
    // Configure S3/MinIO client
    this.s3Client = new AWS.S3({
      endpoint: this.configService.get('S3_ENDPOINT', 'http://localhost:9000'),
      accessKeyId: this.configService.get('S3_ACCESS_KEY', 'minioadmin'),
      secretAccessKey: this.configService.get('S3_SECRET_KEY', 'minioadmin'),
      s3ForcePathStyle: true,
      signatureVersion: 'v4',
    });
  }

  async processJob(jobMessage: ParseJobMessage): Promise<void> {
    try {
      this.logger.log(`Processing job: ${jobMessage.jobId}`);

      // Download file from S3/MinIO
      const fileBuffer = await this.downloadFile(jobMessage.fileKey);

      // Parse the document
      const { transactions, accountInfo } = await this.parseDocument(
        fileBuffer,
        jobMessage.originalFilename,
        jobMessage.password,
      );

      // Publish parsed data to RabbitMQ
      const parsedDataMessage: ParsedDataMessage = {
        jobId: jobMessage.jobId,
        userId: jobMessage.userId,
        parsedData: transactions,
        accountInfo,
      };

      this.rabbitmqClient.emit('parsed_data', parsedDataMessage);
      this.logger.log(`Job ${jobMessage.jobId} processed successfully`);
    } catch (error) {
      this.logger.error(`Error processing job ${jobMessage.jobId}:`, error);
      throw error;
    }
  }

  private async downloadFile(fileKey: string): Promise<Buffer> {
    const bucket = this.configService.get('S3_BUCKET', 'transaction-parser');
    
    const response = await this.s3Client.getObject({
      Bucket: bucket,
      Key: fileKey,
    }).promise();

    return response.Body as Buffer;
  }

  private async parseDocument(
    fileBuffer: Buffer,
    filename: string,
    password?: string,
  ): Promise<{ transactions: ParsedTransactionData[]; accountInfo: AccountInfo }> {
    const fileExtension = filename.split('.').pop()?.toLowerCase();

    let textContent: string;
    let transactions: ParsedTransactionData[] = [];

    switch (fileExtension) {
      case 'pdf':
        textContent = await this.parsePDF(fileBuffer, password);
        break;
      case 'xlsx':
      case 'xls':
        textContent = await this.parseExcel(fileBuffer);
        break;
      case 'csv':
        textContent = await this.parseCSV(fileBuffer);
        break;
      default:
        throw new Error(`Unsupported file format: ${fileExtension}`);
    }

    // Use parser plugins to extract transactions
    const plugin = this.parserPluginsService.findMatchingPlugin(textContent, filename);
    if (plugin) {
      const result = await plugin.parse(fileBuffer, password);
      transactions = result.transactions;
      return result;
    }

    // Fallback to basic parsing if no plugin matches
    return this.basicParse(textContent, filename);
  }

  private async parsePDF(fileBuffer: Buffer, password?: string): Promise<string> {
    const options = password ? { password } : {};
    const data = await pdfParse(fileBuffer, options);
    return data.text;
  }

  private async parseExcel(fileBuffer: Buffer): Promise<string> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(fileBuffer);
    
    let textContent = '';

    for (const worksheet of workbook.worksheets) {
      worksheet.eachRow((row, rowNumber) => {
        const rowData: string[] = [];
        row.eachCell((cell) => {
          rowData.push(cell.value?.toString() || '');
        });
        textContent += rowData.join(' ') + '\n';
      });
    }

    return textContent;
  }

  private async parseCSV(fileBuffer: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
      const results: string[] = [];
      
      csvParser()
        .on('data', (data) => {
          results.push(Object.values(data).join(' '));
        })
        .on('end', () => {
          resolve(results.join('\n'));
        })
        .on('error', reject)
        .write(fileBuffer);
    });
  }

  private basicParse(textContent: string, filename: string): { transactions: ParsedTransactionData[]; accountInfo: AccountInfo } {
    // Basic parsing logic - this would be enhanced with more sophisticated parsing
    const lines = textContent.split('\n');
    const transactions: ParsedTransactionData[] = [];
    
    // Extract account info from filename or content
    const accountInfo: AccountInfo = {
      accountName: 'Default Account',
      institution: 'Unknown Bank',
      accountType: 'Savings',
    };

    // Basic transaction extraction (this is a simplified example)
    for (const line of lines) {
      const amountMatch = line.match(/(\d+\.\d{2})/);
      if (amountMatch) {
        const amount = parseFloat(amountMatch[1]);
        const isDebit = line.toLowerCase().includes('debit') || line.toLowerCase().includes('withdrawal');
        
        transactions.push({
          transactionDate: new Date(),
          description: line.trim(),
          amount,
          transactionType: isDebit ? 'DEBIT' : 'CREDIT',
          isUpi: line.toLowerCase().includes('upi'),
        });
      }
    }

    return { transactions, accountInfo };
  }
}
