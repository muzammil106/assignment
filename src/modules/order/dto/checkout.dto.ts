import { Transform } from 'class-transformer';
import { IsString, IsNotEmpty } from 'class-validator';

export class CheckOutDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  userId: string;
}
