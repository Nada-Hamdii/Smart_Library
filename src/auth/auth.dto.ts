import { ApiProperty, PickType } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MaxLength,
  MinLength,
  ValidateBy,
} from 'class-validator';

export class CredentialsDto {
  @ApiProperty({
    example: 'student@example.test',
    format: 'email',
    maxLength: 255,
  })
  @IsEmail()
  @MaxLength(255)
  email: string;

  @ApiProperty({
    example: 'Student123!',
    format: 'password',
    minLength: 8,
    description: '72 octets UTF-8 maximum (bcrypt)',
  })
  @IsString()
  @MinLength(8)
  @ValidateBy({
    name: 'bcryptLength',
    validator: {
      validate: (value: unknown) =>
        typeof value === 'string' && Buffer.byteLength(value, 'utf8') <= 72,
      defaultMessage: () =>
        'Le mot de passe doit contenir au maximum 72 octets UTF-8',
    },
  })
  password: string;
}

export class ForgotPasswordDto extends PickType(CredentialsDto, [
  'email',
] as const) {}

export class ResetPasswordDto extends PickType(CredentialsDto, [
  'password',
] as const) {
  @ApiProperty({ format: 'password', description: 'Token recu par email' })
  @IsString()
  token: string;
}
