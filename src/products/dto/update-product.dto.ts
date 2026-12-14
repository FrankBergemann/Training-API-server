import { PartialType } from '@nestjs/swagger';
import { CreateProductDto } from './create-product.dto';

// skipNullProperties: false makes only undefined fields optional: null is validated like any other value, so
// { product_name: null } gets a validation message instead of the NOT NULL error of the database.
// category stays nullable through its own @IsOptional() in CreateProductDto
export class UpdateProductDto extends PartialType(CreateProductDto, { skipNullProperties: false }) {}
