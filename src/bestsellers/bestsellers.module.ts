import { Module } from '@nestjs/common';
import { BestsellersController } from './bestsellers.controller';
import { BestsellersService } from './bestsellers.service';
import { PrismaModule } from '../prismaa/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [BestsellersController],
  providers: [BestsellersService],
  exports: [BestsellersService],
})
export class BestsellersModule {}
