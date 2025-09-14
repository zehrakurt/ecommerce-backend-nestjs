import { Module } from '@nestjs/common';
import { SlidersService } from './sliders.service';
import { SlidersController } from './sliders.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [SlidersService],
  controllers: [SlidersController],
  exports: [SlidersService],
})
export class SlidersModule {}
