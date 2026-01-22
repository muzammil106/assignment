import { Transform } from 'class-transformer';
import { IsString, IsNotEmpty } from 'class-validator';

export class GetCartDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  userId: string;
}
