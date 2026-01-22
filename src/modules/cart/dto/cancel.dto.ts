import { Transform } from 'class-transformer';
import { IsString, IsNotEmpty } from 'class-validator';

export class CancelDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  userId: string;

  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  sku: string;
}
