import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt, IsPositive, IsUUID } from 'class-validator';

export class AssignAuthorDto {
  @ApiProperty({ example: 1, minimum: 1, type: 'integer' })
  @IsInt()
  @IsPositive()
  authorId: number;
}

export class AssignCategoriesDto {
  @ApiProperty({
    type: 'array',
    items: { type: 'string', format: 'uuid' },
    description:
      'Remplace les categories. Un tableau vide retire toutes les categories.',
  })
  @IsArray()
  @IsUUID('all', { each: true })
  ids: string[];
}
