import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

// Query string of the list routes that can be filtered by category, e.g. GET /products?category=Electronics
export class CategoryFilterQueryDto {
  @ApiPropertyOptional({ example: 'Electronics', description: 'Only return rows of this category (exact, case-sensitive match)' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  readonly category?: string;
}
