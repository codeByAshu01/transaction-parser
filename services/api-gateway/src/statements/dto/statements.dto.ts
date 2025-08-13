import { ApiProperty } from '@nestjs/swagger';
import { UploadStatementResponse, GetJobStatusResponse, JobStatus } from '@transaction-parser/shared-types';

export class UploadStatementResponseDto implements UploadStatementResponse {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', description: 'Job ID' })
  jobId: string;

  @ApiProperty({ example: 'QUEUED', enum: ['QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED'], description: 'Job status' })
  status: JobStatus;
}

export class GetJobStatusResponseDto implements GetJobStatusResponse {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000', description: 'Job ID' })
  jobId: string;

  @ApiProperty({ example: 'COMPLETED', enum: ['QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED'], description: 'Job status' })
  status: JobStatus;

  @ApiProperty({ example: 'Processing failed', description: 'Error message if any' })
  errorMessage?: string;

  @ApiProperty({ example: '2023-01-01T00:00:00.000Z', description: 'Created timestamp' })
  createdAt: Date;

  @ApiProperty({ example: '2023-01-01T00:05:00.000Z', description: 'Updated timestamp' })
  updatedAt: Date;
}
