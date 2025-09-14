import { IsNumber, IsString, IsOptional, Min } from 'class-validator';

export class CreateNutritionInfoDto {
  @IsNumber()
  @IsOptional()
  @Min(0)
  calories?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  protein?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  carbs?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  fat?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  fiber?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  sugar?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  sodium?: number;

  @IsString()
  @IsOptional()
  servingSize?: string;
}
