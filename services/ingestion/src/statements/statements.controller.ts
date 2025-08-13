import {
  Controller,
  Post,
  Get,
  Param,
  UseInterceptors,
  UploadedFile,
  Body,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes } from '@nestjs/swagger';

import { StatementsService } from './statements.service';
import { UploadStatementResponse, GetJobStatusResponse } from '@transaction-parser/shared-types';

@ApiTags('Statements')
@Controller('statements')
export class StatementsController {
  constructor(private readonly statementsService: StatementsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('statement'))
  @ApiOperation({ summary: 'Upload a financial statement for processing' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 202, description: 'Statement uploaded successfully', type: UploadStatementResponse })
  @ApiResponse({ status: 400, description: 'Invalid file or request' })
  async uploadStatement(
    @UploadedFile() file: Express.Multer.File,
    @Body('password') password: string,
    @Body('userId') userId: string,
  ): Promise<UploadStatementResponse> {
    return this.statementsService.uploadStatement(file, password, userId);
  }

  @Get('jobs/:jobId')
  @ApiOperation({ summary: 'Get job processing status' })
  @ApiResponse({ status: 200, description: 'Job status retrieved', type: GetJobStatusResponse })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async getJobStatus(
    @Param('jobId') jobId: string,
    @Query('userId') userId: string,
  ): Promise<GetJobStatusResponse> {
    return this.statementsService.getJobStatus(jobId, userId);
  }
}
