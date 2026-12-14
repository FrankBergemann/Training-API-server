// Range of the PostgreSQL INTEGER (and SERIAL) columns
export const MIN_DB_INTEGER = -2147483648;
export const MAX_DB_INTEGER = 2147483647;

// ParseIntPipe accepts any integer, but the database answers an id outside this range with error 22003 instead of
// "no row": such an id cannot exist, so it can be reported as unknown without asking the database
export function isDbInteger(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_DB_INTEGER && value <= MAX_DB_INTEGER;
}
