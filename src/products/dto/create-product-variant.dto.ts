import { IsString, IsNumber, IsOptional, Min } from 'class-validator';

export class CreateProductVariantDto {
  @IsString()
  type: string; // "aroma", "boyut", "renk" vb.

  @IsString()
  value: string; // "çilek", "büyük", "kırmızı" vb.

  @IsNumber()
  @IsOptional()
  @Min(0)
  price?: number; // Ek fiyat varsa

  @IsNumber()
  @IsOptional()
  @Min(0)
  stock?: number = 0;
}
