import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MaxLength, IsNumber,
 IsInt, Min, IsOptional } from 'class-validator';
export class CreateBookDto {
 @ApiProperty({ example: 'Clean Code' })
 @IsString() @IsNotEmpty() @MaxLength(150) title: string;
 @ApiProperty({ example: 'TEST-001' })
 @IsString() @IsNotEmpty() @MaxLength(20) isbn: string;
 @ApiProperty({ example: 85 }) @IsNumber() @Min(0) price: number;
 @ApiProperty({ example: 10 }) @IsInt() @Min(0) stock: number;
 @ApiProperty({ example: 2008 }) @IsInt() @Min(1000) year: number;
 @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
}
