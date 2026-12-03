import { ApiProperty } from '@nestjs/swagger';

// Response body of GET /purchases/quantity/users, one row per user
export class UserPurchasedQuantityDto {
  name!: string;
  /** sum of the quantities of all purchases of the user, 0 if there are none */
  quantity!: number;
  @ApiProperty({ multipleOf: 0.01, example: 59.97, description: 'sum of the total_price of all purchases of the user, 0 if there are none' })
  revenue!: number;
}

// Response body of GET /purchases/quantity/products, one row per product name
export class ProductPurchasedQuantityDto {
  product_name!: string;
  /** sum of the quantities of all purchases of products with this name, 0 if there are none */
  quantity!: number;
  @ApiProperty({ multipleOf: 0.01, example: 59.97, description: 'sum of the total_price of all purchases of products with this name, 0 if there are none' })
  revenue!: number;
}

// Response body of GET /purchases/quantity/categories, one row per category present in the purchases table
export class CategoryPurchasedQuantityDto {
  category!: string;
  /** sum of the quantities of all purchases in this category */
  quantity!: number;
  @ApiProperty({ multipleOf: 0.01, example: 59.97, description: 'sum of the total_price of all purchases in this category' })
  revenue!: number;
}
