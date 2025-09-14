import { IsString, IsInt, IsBoolean, IsOptional, MinLength } from 'class-validator';

export class CreateAddressDto {
  @IsString()
  @MinLength(2)
  title: string;

  @IsString()
  @MinLength(2)
  firstName: string;

  @IsString()
  @MinLength(2)
  lastName: string;

  @IsString()
  @MinLength(10)
  phone: string;

  @IsString()
  @MinLength(10)
  address: string;

  @IsInt()
  districtId: number;

  @IsString()
  @IsOptional()
  postalCode?: string;

  @IsBoolean()
  @IsOptional()
  isDefault?: boolean = false;
}
