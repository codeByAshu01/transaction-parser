import {
  Controller,
  Post,
  Get,
  Param,
  UseInterceptors,
  UploadedFile,
  Body,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes, ApiBearerAuth } from '@nestjs/swagger';

import { StatementsService } from './statements.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UploadStatementResponse, GetJobStatusResponse } from '@transaction-parser/shared-types';
import { UploadStatementResponseDto, GetJobStatusResponseDto } from './dto/statements.dto';

@ApiTags('Statements')
@Controller('statements')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class StatementsController {
  constructor(private readonly statementsService: StatementsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('statement'))
  @ApiOperation({ summary: 'Upload a financial statement for processing' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 202, description: 'Statement uploaded successfully', type: UploadStatementResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid file or request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async uploadStatement(
    @UploadedFile() file: Express.Multer.File,
    @Body('password') password: string,
    @Request() req: any,
  ): Promise<UploadStatementResponse> {
    return this.statementsService.uploadStatement(file, password, req.user.userId);
  }

  @Get('jobs/:jobId')
  @ApiOperation({ summary: 'Get job processing status' })
  @ApiResponse({ status: 200, description: 'Job status retrieved', type: GetJobStatusResponseDto })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async getJobStatus(
    @Param('jobId') jobId: string,
    @Request() req: any,
  ): Promise<GetJobStatusResponse> {
    return this.statementsService.getJobStatus(jobId, req.user.userId);
  }
}
