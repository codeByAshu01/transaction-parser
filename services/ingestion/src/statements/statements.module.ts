import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsModule } from '@nestjs/microservices';

import { StatementsController } from './statements.controller';
import { StatementsService } from './statements.service';
import { Job } from './entities/job.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Job]),
    ClientsModule,
  ],
  controllers: [StatementsController],
  providers: [StatementsService],
})
export class StatementsModule {}
