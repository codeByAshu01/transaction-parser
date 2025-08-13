import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { NormalizationService } from './normalization.service';
import { ParsedDataMessage } from '@transaction-parser/shared-types';

@ApiTags('Normalization')
@Controller('normalization')
export class NormalizationController {
  constructor(private readonly normalizationService: NormalizationService) {}

  @Post('process')
  @ApiOperation({ summary: 'Process parsed data for normalization' })
  @ApiResponse({ status: 200, description: 'Data processed successfully' })
  async processParsedData(@Body() parsedDataMessage: ParsedDataMessage): Promise<void> {
    return this.normalizationService.processParsedData(parsedDataMessage);
  }
}
