import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';

export class CreateAuthorDto {
  @ApiProperty({ example: 'Ada Lovelace', maxLength: 255 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(255)
  name: string;
  @ApiProperty({ example: 'ada@example.com', format: 'email' })
  @IsEmail()
  @MaxLength(255)
  email: string;
}
