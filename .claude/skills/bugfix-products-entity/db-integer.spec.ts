import { MAX_DB_INTEGER, MIN_DB_INTEGER, isDbInteger } from './db-integer';

describe('isDbInteger', () => {
  it.each([0, 1, -1, MIN_DB_INTEGER, MAX_DB_INTEGER])('accepts %p', (value) => {
    expect(isDbInteger(value)).toBe(true);
  });

  it.each([MAX_DB_INTEGER + 1, MIN_DB_INTEGER - 1, 1e20, 1.5, NaN, Infinity])('rejects %p', (value) => {
    expect(isDbInteger(value)).toBe(false);
  });
});
