import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { QuantitySortQueryDto, parseQuantitySort } from './quantity-sort-query.dto';

describe('QuantitySortQueryDto', () => {
  const errors = (query: object) => validateSync(plainToInstance(QuantitySortQueryDto, query));

  it.each(['quantity', '-quantity', 'revenue', '-revenue', 'quantity,revenue', '-revenue,quantity', '-quantity,-revenue'])(
    'accepts sort=%s', (sort) => {
    expect(errors({ sort })).toHaveLength(0);
  });

  it('accepts a missing sort', () => {
    expect(errors({})).toHaveLength(0);
  });

  it.each(['', 'price', 'Quantity', '+revenue', '--revenue', 'quantity,quantity', 'revenue,-revenue', 'quantity,revenue,quantity', 'quantity,', ',revenue', 'quantity;DROP TABLE purchases'])(
    'rejects sort=%s', (sort) => {
    expect(errors({ sort })).not.toHaveLength(0);
  });

  it('rejects sort given twice', () => {
    expect(errors({ sort: ['quantity', 'revenue'] })).not.toHaveLength(0);
  });
});

describe('parseQuantitySort', () => {
  it('returns undefined without sort, so the default order applies', () => {
    expect(parseQuantitySort(undefined)).toBeUndefined();
  });

  it('parses fields and directions in order', () => {
    expect(parseQuantitySort('-revenue,quantity')).toEqual([
      { field: 'revenue', descending: true },
      { field: 'quantity', descending: false },
    ]);
  });
});
