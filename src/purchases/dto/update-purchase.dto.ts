import { PartialType } from '@nestjs/swagger';
import { CreatePurchaseDto } from './create-purchase.dto';

// skipNullProperties: false makes only undefined fields optional: null is validated like any other value, so
// { user_id: null } gets a validation message instead of the NOT NULL error of the database
export class UpdatePurchaseDto extends PartialType(CreatePurchaseDto, { skipNullProperties: false }) {}
