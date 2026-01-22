import { Transform } from 'class-transformer';
import { IsString, IsNotEmpty, IsNumber } from 'class-validator';

export class ReserveDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  userId: string;

  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  sku: string;

  @IsNotEmpty()
  @IsNumber()
  quantity: number;
}
