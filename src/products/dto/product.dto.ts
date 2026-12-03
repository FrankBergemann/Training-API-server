import { ApiProperty, PickType } from '@nestjs/swagger';

// products.price is a NUMERIC(10,2) column
export const MAX_PRICE = 99999999.99;
export const PRICE_DECIMALS_MESSAGE = '$property must be a number with at most 2 decimal places';

// Response body of a products table row
export class ProductDto {
  id!: number;
  product_name!: string;
  sku!: string;
  @ApiProperty({ multipleOf: 0.01, example: 19.99, description: 'at most 2 decimal places' })
  price!: number;
  quantity!: number;
  category!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  created_at!: string;
}

// Response body of GET /products
export class ProductNameDto extends PickType(ProductDto, ['id', 'product_name'] as const) {}
