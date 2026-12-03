import { ApiProperty } from '@nestjs/swagger';

// Response body of a purchases table row
export class PurchaseDto {
  id!: number;
  user_id!: number;
  product_id!: number;
  /** copied from the product */
  category!: string;
  quantity!: number;
  @ApiProperty({ multipleOf: 0.01, example: 59.97, description: 'product price * quantity, at most 2 decimal places' })
  total_price!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  created_at!: string;
}
