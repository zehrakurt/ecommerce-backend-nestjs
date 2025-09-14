import { IsString, IsOptional } from 'class-validator';

export class CreateOrderDto {
  @IsString()
  addressId: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
