import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';

import { Job } from './entities/job.entity';
import { UploadStatementResponse, GetJobStatusResponse, ParseJobMessage } from '@transaction-parser/shared-types';

@Injectable()
export class StatementsService {
  private s3Client: AWS.S3;

  constructor(
    @InjectRepository(Job)
    private jobsRepository: Repository<Job>,
    @Inject('RABBITMQ_SERVICE') private readonly rabbitmqClient: ClientProxy,
    private configService: ConfigService,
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
      // Generate unique file key
      const fileKey = `statements/${userId}/${uuidv4()}-${file.originalname}`;
      const bucket = this.configService.get('S3_BUCKET', 'transaction-parser');

      // Upload file to S3/MinIO
      await this.s3Client.upload({
        Bucket: bucket,
        Key: fileKey,
        Body: file.buffer,
        ContentType: file.mimetype,
      }).promise();

      // Create job record
      const job = this.jobsRepository.create({
        user_id: userId,
        status: 'QUEUED',
        file_key: fileKey,
        original_filename: file.originalname,
      });

      const savedJob = await this.jobsRepository.save(job);

      // Publish job to RabbitMQ
      const jobMessage: ParseJobMessage = {
        jobId: savedJob.job_id,
        userId,
        fileKey,
        originalFilename: file.originalname,
        password,
      };

      this.rabbitmqClient.emit('parse_job', jobMessage);

      return {
        jobId: savedJob.job_id,
        status: savedJob.status,
      };
    } catch (error) {
      throw new BadRequestException(`Failed to upload file: ${error.message}`);
    }
  }

  async getJobStatus(jobId: string, userId: string): Promise<GetJobStatusResponse> {
    const job = await this.jobsRepository.findOne({
      where: { job_id: jobId, user_id: userId },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return {
      jobId: job.job_id,
      status: job.status,
      errorMessage: job.error_message,
      createdAt: job.created_at,
      updatedAt: job.updated_at,
    };
  }

  async updateJobStatus(jobId: string, status: string, errorMessage?: string): Promise<void> {
    await this.jobsRepository.update(jobId, {
      status,
      error_message: errorMessage,
    });
  }
}
