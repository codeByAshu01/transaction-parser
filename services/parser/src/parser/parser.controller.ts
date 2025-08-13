import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { ParserService } from './parser.service';
import { ParseJobMessage } from '@transaction-parser/shared-types';

@ApiTags('Parser')
@Controller('parser')
export class ParserController {
  constructor(private readonly parserService: ParserService) {}

  @Post('process')
  @ApiOperation({ summary: 'Process a parsing job' })
  @ApiResponse({ status: 200, description: 'Job processed successfully' })
  async processJob(@Body() jobMessage: ParseJobMessage): Promise<void> {
    return this.parserService.processJob(jobMessage);
  }
}
