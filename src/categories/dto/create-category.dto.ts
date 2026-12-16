import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Informatique', maxLength: 255 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(255)
  name: string;
}
