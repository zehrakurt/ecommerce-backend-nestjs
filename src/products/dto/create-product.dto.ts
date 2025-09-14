import { IsString, IsNumber, IsOptional, IsArray, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateProductVariantDto } from './create-product-variant.dto';
import { CreateNutritionInfoDto } from './create-nutrition-info.dto';

export class CreateProductDto {
  @IsString()
  name: string;

  @IsString()
  slug: string;

  @IsString()
  shortDescription: string;

  @IsString()
  longDescription: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsNumber()
  categoryId: number;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreateProductVariantDto)
  variants?: CreateProductVariantDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateNutritionInfoDto)
  nutritionInfo?: CreateNutritionInfoDto;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  ingredients?: string[];

  @IsArray()
  @IsOptional()
  photos?: { url: string; alt?: string; isMain?: boolean }[];
}
