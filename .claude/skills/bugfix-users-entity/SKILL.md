---
name: bugfix-users-entity
description: Fix the 10 server bugs of the Users entity (POST /users, PUT /users/{name}) that the companion client project ../training-ta-playwright-api detects with its @server-bug tests in tests/rest-api/nestjs.api.users.spec.ts - age 0 stored as null, age beyond INTEGER and name/email beyond VARCHAR(255) answered with 500, blank (whitespace-only) names accepted, emails unique only case-sensitively, and quoted blank email name parts like "   "@example.com accepted. Use when asked to fix the users bugs, the @server-bug tests of the users entity, or the failing users tests of the Playwright API project.
---

# Fix the 10 server bugs of the Users entity

The companion project `../training-ta-playwright-api` tags tests that fail because of a server bug with `@server-bug`
and names the cause in an `issue` annotation. For the users entity there are 10 of them, all in
`tests/rest-api/nestjs.api.users.spec.ts`. This skill fixes the server so all 10 pass without breaking the others.

Do not change the companion project: its tests are the specification. Read its `issue` annotations first if anything
below no longer matches the code.

## The 10 bugs and their fixes

| # | Failing test (`Test ... endpoint, ...`) | Cause | Fix (step) |
|---|---|---|---|
| 1 | POST, create user with age 0 | `createUser()` stores `user.age \|\| null`, so 0 becomes null | 1 |
| 2 | POST, reject age beyond integer range | no `@Max(2147483647)`, pg error 22003 answered with 500 | 3, 4 |
| 3 | PUT, reject age beyond integer range | same, `UpdateUserDto` inherits from `CreateUserDto` | 3, 4 |
| 4 | POST, reject name longer than 255 characters | no `@MaxLength(255)`, pg error 22001 answered with 500 | 3, 4 |
| 5 | POST, reject name of only spaces | `@IsNotEmpty()` only rejects `""` | 2, 3 |
| 6 | POST, reject name of only whitespace characters | same (`" \t\n "`) | 2, 3 |
| 7 | POST, reject duplicate email in other case | `users_email_key` compares case-sensitively | 5, 4 |
| 8 | PUT, reject email of another user in other case | same | 5, 4 |
| 9 | POST, reject email whose quoted name part is only spaces | `@IsEmail()` accepts `"   "@example.com` | 2, 3 |
| 10 | PUT, reject email whose quoted name part is only spaces | same | 2, 3 |

Expected responses: 400 with the ValidationPipe message (`age must not be greater than 2147483647`,
`name must be shorter than or equal to 255 characters`), 400 with any message for blank names and blank email name
parts, 409 `Conflict` for the case-insensitive duplicate email, and in every rejected case no user created or changed.

## Steps

### 1. Keep age 0 — `utils/db/base/crud-users.ts`

In `createUser()`, in the `values` array of the INSERT:

```ts
user.age ?? null,      // was: user.age || null
```

(`updateUserByName()` already stores 0 correctly; leave it.)

### 2. Add the blank-string validators — `src/common/validators/`

Create `src/common/validators/not-blank.validator.ts` and its unit test `not-blank.validator.spec.ts` by copying the
two templates in this skill's folder (`.claude/skills/bugfix-users-entity/not-blank.validator.ts` and
`not-blank.validator.spec.ts`) unchanged. They define:

- `@IsNotBlank()` — rejects strings of whitespace only, message `$property must not be blank`
- `@HasNonBlankEmailNamePart()` — rejects emails whose name part (before the last `@`) is blank, also quoted and
  with escapes (`"   "@…`, `""@…`, `"\ "@…`), message `$property must not have a blank name part`

Both pass non-strings, `""` and (for the email) strings without `@`, so `@IsString()`, `@IsNotEmpty()` and
`@IsEmail()` stay the only source of their messages: one message per mistake. The companion tests for empty and
invalid names/emails compare the full message list, so this matters.

### 3. Validate limits and blanks — `src/users/dto/create-user.dto.ts`

```ts
import { IsBoolean, IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { HasNonBlankEmailNamePart, IsNotBlank } from '../../common/validators/not-blank.validator';

export const USER_STATUSES = ['active', 'inactive'] as const;

// Limits of the users columns name/email VARCHAR(255) and age INTEGER, see utils/db/base/pg-database.ts
export const MAX_USER_NAME_LENGTH = 255;
export const MAX_USER_EMAIL_LENGTH = 255;
export const MAX_USER_AGE = 2147483647;
```

and on the properties:

- `name`: add `@IsNotBlank()` and `@MaxLength(MAX_USER_NAME_LENGTH)` after `@IsNotEmpty()`
- `email`: add `@HasNonBlankEmailNamePart()` and `@MaxLength(MAX_USER_EMAIL_LENGTH)` after `@IsEmail()`
- `age`: add `@Max(MAX_USER_AGE)` after `@Min(0)`

`UpdateUserDto` is `PartialType(CreateUserDto)`, so PUT gets the same checks; don't touch it.

### 4. Map the remaining DB errors — `src/common/db/map-db-error.ts`

Safety net for values that still reach the database, and the 409 message for the new index:

- add to `PG_CLIENT_ERRORS`:
  ```ts
  '22001', // string_data_right_truncation, value longer than its VARCHAR column
  '22003', // numeric_value_out_of_range, e.g. age beyond INTEGER
  ```
- add to `UNIQUE_CONSTRAINT_MESSAGES`:
  ```ts
  users_email_lower_key: (value) => `User with email ${value} already exists (ignoring case)`,
  ```

In `src/common/db/map-db-error.spec.ts` add the row
`['users_email_lower_key', 'lower((email)::text)', 'john@example.com', 'User with email john@example.com already exists (ignoring case)']`
to the unique-violation `it.each`, and a test that codes `22001` and `22003` are mapped to `BadRequestException`
with the pg message (next to the existing 400 test, using its `pgError()` helper).

### 5. Make emails unique regardless of case — `utils/db/base/pg-database.ts`

In `createUsersTable()`, right after `await pool.query(query);`:

```ts
// Email addresses are unique regardless of case, users_email_key only compares them case-sensitively
await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key ON users (LOWER(email));');
```

Keep `users_email_key`. The index must also be created in the **existing** database: step 7 does that. If creating
it fails with 23505, the table already holds emails that differ only in case: tell the user and ask before deleting
or changing any rows.

## 6. Verify the server (use the `devcontainer-run` skill for every command)

```bash
npm run lint
npm run build
npm test
npm run openapi:export    # openapi.json gets maxLength 255 for name/email and maximum 2147483647 for age
```

All unit tests must pass, including the new validator and map-db-error tests.

## 7. Apply the index and verify with the companion project

1. `./testAll.sh db` in this project (re-runs `database-init.ts`, which calls `createUsersTable()` and creates the
   index; existing rows are kept).
2. The dev server reloads by itself (HMR); check `docker logs` that it is up (see `devcontainer-run`).
3. In `../training-ta-playwright-api`, run the users tests:
   ```bash
   npx playwright test --workers=1 tests/rest-api/nestjs.api.users.spec.ts
   ```
   All tests must pass, the 10 `@server-bug` tests included. Then run the full `./testAll.sh api` there: the number of
   failures must drop by exactly 10 (the remaining failures are the products and purchases `@server-bug` tests).

The companion project validates responses against its own copy `contracts/openapi.json`. Don't change it; tell the
user that the server's `openapi.json` now documents the new limits, in case they want to update the contract.

## Report

List the changed files, the unit test result, and the companion test result (passed/failed counts before and after).
Do not commit unless the user asks.
