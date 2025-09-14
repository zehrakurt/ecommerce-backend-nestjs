import { Controller, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ProductPhotosService } from './product-photos.service';
import { CreatePhotoDto } from './dto/create-photo.dto';
import { UpdatePhotoDto } from './dto/update-photo.dto';

@Controller('product-photos')
export class ProductPhotosController {
  constructor(private readonly productPhotosService: ProductPhotosService) {}

  @Post()
  async create(@Body() createPhotoDto: CreatePhotoDto) {
    return this.productPhotosService.create(createPhotoDto);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updatePhotoDto: UpdatePhotoDto,
  ) {
    return this.productPhotosService.update(Number(id), updatePhotoDto);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.productPhotosService.delete(Number(id));
  }
}
