import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';
import {  ProductPhotosController } from './product-photos.controller';
import {ProductPhotosService} from './product-photos.service'

@Module({
  imports: [],
  controllers: [ProductsController, ProductPhotosController],
  providers: [ProductsService,ProductPhotosService, PrismaService],
})
export class ProductsModule {}
