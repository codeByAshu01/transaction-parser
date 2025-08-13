import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as FormData from 'form-data';

import { UploadStatementResponse, GetJobStatusResponse } from '@transaction-parser/shared-types';

@Injectable()
export class StatementsService {
  private readonly ingestionServiceUrl: string;

  constructor(private configService: ConfigService) {
    this.ingestionServiceUrl = this.configService.get('INGESTION_SERVICE_URL', 'http://localhost:3002');
  }

  async uploadStatement(
    file: Express.Multer.File,
    password: string | undefined,
    userId: string,
  ): Promise<UploadStatementResponse> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    // Validate file type
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Only PDF, Excel, and CSV files are supported.');
    }

    try {
      const formData = new FormData();
      formData.append('statement', file.buffer, { filename: file.originalname });
      if (password) {
        formData.append('password', password);
      }
      formData.append('userId', userId);

      const response = await axios.post(
        `${this.ingestionServiceUrl}/statements/upload`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        },
      );

      return response.data;
    } catch (error) {
      if (error.response?.status === 400) {
        throw new BadRequestException(error.response.data.message);
      }
      throw error;
    }
  }

  async getJobStatus(jobId: string, userId: string): Promise<GetJobStatusResponse> {
    try {
      const response = await axios.get(
        `${this.ingestionServiceUrl}/statements/jobs/${jobId}`,
        {
          params: { userId },
        },
      );
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new BadRequestException('Job not found');
      }
      throw error;
    }
  }
}
