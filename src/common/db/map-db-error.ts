import { BadRequestException, ConflictException } from '@nestjs/common';

// Postgres error codes caused by invalid client input
const PG_CLIENT_ERRORS = new Set([
  '23502', // not_null_violation, e.g. product without category
  '23503', // foreign_key_violation, unknown user_id / product_id
  '23514', // check_violation, quantity <= 0
  '22P02', // invalid_text_representation, non-numeric id
  '22001', // string_data_right_truncation, value longer than its VARCHAR column
  '22003', // numeric_value_out_of_range, e.g. age beyond INTEGER
]);

const PG_UNIQUE_VIOLATION = '23505';

// Conflict message per unique constraint in utils/db/base/pg-database.ts
const UNIQUE_CONSTRAINT_MESSAGES: Record<string, (value: string) => string> = {
  users_name_key: (value) => `User with name ${value} already exists`,
  users_email_key: (value) => `User with email ${value} already exists`,
  users_email_lower_key: (value) => `User with email ${value} already exists (ignoring case)`,
  products_sku_key: (value) => `Product with sku ${value} already exists`,
  products_sku_lower_key: (value) => `Product with sku ${value} already exists (ignoring case)`,
};

// Bad-request message per foreign key in utils/db/base/pg-database.ts; the value is the unknown id.
// purchases_product_id_fkey needs none: the trigger purchases_set_category raises it with its own message
const FOREIGN_KEY_MESSAGES: Record<string, (value: string) => string> = {
  purchases_user_id_fkey: (value) => `User with id ${value} does not exist`,
};

const PG_FOREIGN_KEY_VIOLATION = '23503';

export type PgError = { code?: string; message?: string; constraint?: string; detail?: string; column?: string; table?: string };

function conflictMessage(pgError: PgError): string {
  // detail looks like: Key (sku)=(FRU-BAN-001) already exists.
  const value = pgError.detail?.match(/^Key \(.+?\)=\((.*)\) already exists\.$/)?.[1];
  const toMessage = pgError.constraint ? UNIQUE_CONSTRAINT_MESSAGES[pgError.constraint] : undefined;
  if (toMessage && value !== undefined) {
    return toMessage(value);
  }
  return pgError.detail ?? pgError.message ?? 'Unique constraint violated';
}

function foreignKeyMessage(pgError: PgError): string | undefined {
  // detail looks like: Key (user_id)=(123) is not present in table "users".
  const value = pgError.detail?.match(/^Key \(.+?\)=\((.*)\) is not present in table/)?.[1];
  const toMessage = pgError.constraint ? FOREIGN_KEY_MESSAGES[pgError.constraint] : undefined;
  return toMessage && value !== undefined ? toMessage(value) : undefined;
}

// Report constraint violations caused by the request body as 400/409 instead of 500
export async function mapDbError<T>(dbCall: () => Promise<T>): Promise<T> {
  try {
    return await dbCall();
  } catch (error) {
    const pgError = error as PgError;
    if (pgError.code === PG_UNIQUE_VIOLATION) {
      throw new ConflictException(conflictMessage(pgError));
    }
    if (pgError.code === PG_FOREIGN_KEY_VIOLATION) {
      throw new BadRequestException(foreignKeyMessage(pgError) ?? pgError.message);
    }
    if (pgError.code && PG_CLIENT_ERRORS.has(pgError.code)) {
      throw new BadRequestException(pgError.message);
    }
    throw error;
  }
}
