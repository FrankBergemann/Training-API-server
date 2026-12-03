import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';
import type { QuantitySort } from '../../../utils/db/base/crud-purchases';

// One or both of quantity and revenue, each at most once, comma-separated, "-" for descending
const SORT_PATTERN = /^(-?quantity(,-?revenue)?|-?revenue(,-?quantity)?)$/;

// Query string of GET /purchases/quantity/{users,products,categories}, e.g. ?sort=-revenue,quantity
export class QuantitySortQueryDto {
  @ApiPropertyOptional({
    example: '-revenue,quantity',
    description: 'Sort fields quantity (sold items) and/or revenue, comma-separated, a leading "-" means descending. '
      + 'Ties are ordered by name. Without sort, the route\'s default order applies',
  })
  @IsOptional()
  @IsString()
  @Matches(SORT_PATTERN, { message: 'sort must be quantity and/or revenue, comma-separated, each optionally prefixed with "-", e.g. -revenue,quantity' })
  readonly sort?: string;
}

// "-revenue,quantity" -> [{ field: 'revenue', descending: true }, { field: 'quantity', descending: false }]
// Only called after the ValidationPipe accepted the value
export function parseQuantitySort(sort: string | undefined): QuantitySort | undefined {
  if (sort === undefined) {
    return undefined;
  }
  return sort.split(',').map((part) => ({
    field: part.replace(/^-/, '') as QuantitySort[number]['field'],
    descending: part.startsWith('-'),
  }));
}
