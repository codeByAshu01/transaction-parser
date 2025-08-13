import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';

import { ParserService } from './parser.service';
import { ParserController } from './parser.controller';
import { ParserPluginsService } from './parser-plugins.service';

@Module({
  imports: [ClientsModule],
  controllers: [ParserController],
  providers: [ParserService, ParserPluginsService],
})
export class ParserModule {}
