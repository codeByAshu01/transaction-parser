import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';

import { NormalizationService } from './normalization.service';
import { NormalizationController } from './normalization.controller';

@Module({
  imports: [ClientsModule],
  controllers: [NormalizationController],
  providers: [NormalizationService],
  exports: [NormalizationService],
})
export class NormalizationModule {}
