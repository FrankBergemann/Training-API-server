---
name: bugfix-purchases-entity
description: Fix the 23 server bugs of the Purchases entity (POST/PUT/GET/DELETE /purchases..., including the /purchases/user/{userId} and /purchases/product/{productId} routes) that the companion client project ../training-ta-playwright-api detects with its @server-bug tests in tests/rest-api/nestjs.api.purchases.spec.ts - raw Postgres messages for an unknown user, a product without category, null user_id and a total_price beyond NUMERIC(12,2), ids beyond the INTEGER range in path or body answered with 500, and quantity-only updates that change the purchase's category or reprice it. Use when asked to fix the purchases bugs, the @server-bug tests of the purchases entity, or the failing purchases tests of the Playwright API project.
---

# Fix the 23 server bugs of the Purchases entity

The companion project `../training-ta-playwright-api` tags tests that fail because of a server bug with `@server-bug`
and names the cause in an `issue` annotation. For the purchases entity there are 23 of them, all in
`tests/rest-api/nestjs.api.purchases.spec.ts`. This skill fixes the server so all 23 pass without breaking the others.

Do not change the companion project: its tests are the specification. Read its `issue` annotations first if anything
below no longer matches the code.

Templates are in this skill's folder, `.claude/skills/bugfix-purchases-entity/`.

## Do not fix this in the database trigger

The client's `./testAll.sh api` (and `db`) first runs the **client's own** `utils/db/base/database-init.ts`, which
drops and re-creates the function `set_purchase_category()` and the trigger `purchases_set_category` with *its*
definition. Any change to them made here would be undone on every client run. So: leave the trigger and the
`createPurchasesTable()` SQL as they are, and fix everything in the server's TypeScript and in the SQL statements of
`utils/db/base/crud-purchases.ts`. The fix then works with either version of the trigger.

## The 23 bugs and their fixes

| Tests | Bug (expected answer) | Step |
|---|---|---|
| 2 | POST/PUT with an unknown `user_id` → raw FK message (expected 400 `User with id N does not exist`) | 3 |
| 2 | POST/PUT with a product without category → raw NOT NULL message (expected 400 `Product with id N has no category`) | 5 |
| 1 | PUT `user_id: null` → raw NOT NULL message (expected a validation message) | 2 |
| 3 | GET/PUT/DELETE `/purchases/2147483648` → 500 (expected 404 `Purchase with id N not found`) | 5 |
| 4 | GET `/purchases/user/2147483648`, `.../quantity`, `/purchases/product/2147483648`, `.../quantity` → 500 (expected 200 with `[]` or `0`) | 5 |
| 6 | POST/PUT with `user_id`, `product_id` or `quantity` 2147483648 → raw "out of range" message (expected 400 `<field> must not be greater than 2147483647`) | 1 |
| 2 | POST/PUT where price × quantity exceeds NUMERIC(12,2) → raw "numeric field overflow" (expected 400 without raw message) | 5 |
| 3 | PUT with only `quantity`, after the product's category changed / was removed / its price changed → category or price taken from the product (expected: the purchase keeps the category and unit price it was bought at) | 4 |

## Prerequisite

`src/common/db/db-integer.ts` (`MAX_DB_INTEGER`, `isDbInteger()`) comes from the `bugfix-products-entity` skill. If it
is missing, copy `db-integer.ts` and `db-integer.spec.ts` from `.claude/skills/bugfix-products-entity/` to
`src/common/db/` first.

## Steps

### 1. INTEGER limits — `src/purchases/dto/create-purchase.dto.ts`

Replace the file with the template `create-purchase.dto.ts`: it adds `@Max(MAX_DB_INTEGER)` to `user_id`,
`product_id` and `quantity`.

### 2. Validate null on PUT — `src/purchases/dto/update-purchase.dto.ts`

```ts
// skipNullProperties: false makes only undefined fields optional: null is validated like any other value, so
// { user_id: null } gets a validation message instead of the NOT NULL error of the database
export class UpdatePurchaseDto extends PartialType(CreatePurchaseDto, { skipNullProperties: false }) {}
```

### 3. Message for an unknown user — `src/common/db/map-db-error.ts`

- Export the type and add the fields `column` and `table`:
  `export type PgError = { code?: string; message?: string; constraint?: string; detail?: string; column?: string; table?: string };`
- Add a map `FOREIGN_KEY_MESSAGES` with `purchases_user_id_fkey: (value) => \`User with id ${value} does not exist\``,
  a constant `PG_FOREIGN_KEY_VIOLATION = '23503'`, and a function `foreignKeyMessage(pgError)` that takes the value
  from the detail `Key (user_id)=(123) is not present in table "users".` (regex
  `/^Key \(.+?\)=\((.*)\) is not present in table/`).
- In `mapDbError()`, before the `PG_CLIENT_ERRORS` check:
  `if (pgError.code === PG_FOREIGN_KEY_VIOLATION) throw new BadRequestException(foreignKeyMessage(pgError) ?? pgError.message);`

An unknown product needs nothing: the trigger already raises 23503 with the message `Product with id N does not exist`
and no detail, so the pg message is kept. In `map-db-error.spec.ts` add a test for a `purchases_user_id_fkey`
violation with that detail, expecting `User with id 123 does not exist`.

### 4. Keep category and unit price — `updatePurchase()` in `utils/db/base/crud-purchases.ts`

The old code always set `product_id = COALESCE($p, product_id)` and `total_price = current price × quantity`. Setting
`product_id` fires the trigger (`BEFORE UPDATE OF product_id`), which copies the product's current category. Replace
the block that handles `product_id`/`quantity` (keep the `user_id` block before it) with:

```ts
    // On the right-hand side of SET, quantity and total_price are the values before the update
    let quantity = 'quantity';
    if (updates.quantity !== undefined) {
      quantity = `$${paramCount++}::integer`;
      values.push(updates.quantity);
      fields.push(`quantity = ${quantity}`);
    }
    if (updates.product_id !== undefined) {
      const productId = `$${paramCount++}::integer`;
      values.push(updates.product_id);
      fields.push(`product_id = ${productId}`);
      fields.push(`total_price = (SELECT price FROM products WHERE id = ${productId}) * ${quantity}`);
    } else if (updates.quantity !== undefined) {
      fields.push(`total_price = total_price / quantity * ${quantity}`);
    }
```

and update the function's doc comment accordingly. `total_price / quantity` is exact in NUMERIC, because
`total_price` was price (2 decimals) × integer quantity. A `user_id`-only update now sets only `user_id`.

### 5. Range checks and purchase errors — `src/purchases/purchases.service.ts`

- Import `PgError` with `mapDbError`, and `isDbInteger` from `../common/db/db-integer`.
- Add `export const MAX_TOTAL_PRICE = 9999999999.99;` and a module function
  `mapPurchaseDbError(dbCall, productId)` that calls `mapDbError()` around a try/catch which turns
  - `code === '23502' && column === 'category' && productId !== undefined` into
    `BadRequestException(\`Product with id ${productId} has no category\`)`
  - `code === '22003'` into `BadRequestException(\`total_price (price * quantity) must not be greater than ${MAX_TOTAL_PRICE}\`)`
    (the DTOs already reject ids and quantities beyond INTEGER, so here 22003 can only be `total_price`)

  and rethrows everything else.
- `createDBPurchase()`: `mapPurchaseDbError(() => createPurchase(dto), dto.product_id)`
- `updatePurchaseById()`: after the "No fields to update" check,
  `isDbInteger(id) ? await mapPurchaseDbError(() => updatePurchase(id, updateData), updateData.product_id) : null`
  (null then gives the existing 404)
- `getPurchaseById()`: `isDbInteger(id) ? await getPurchaseById(id) : null`
- `deletePurchaseById()`: `if (!isDbInteger(id) || !await deletePurchase(id))`
- `getPurchasesByUserId` / `getPurchasesByProductId`: return `[]`, `getPurchasedQuantityByUserId` /
  `getPurchasedQuantityByProductId`: return `0` when the id is not `isDbInteger()`

Don't touch the controller: ids that are not integers at all stay a 400 from `ParseIntPipe`.

### 6. Unit tests

Copy the templates `purchases.service.spec.ts` (replaces the existing one in `src/purchases/`) and
`purchase-dto.validation.spec.ts` (to `src/purchases/dto/`). The service spec mocks only `createPurchase` and
`updatePurchase`; the range tests never reach the database.

## 7. Verify the server

Commands run in the dev container (see the `devcontainer-run` skill; if `node` is on the PATH you already are inside
it, run them directly):

```bash
npx jest                  # all unit tests must pass
npm run lint              # may fail with "Cannot find package 'eslint-plugin-prettier'": missing dev dependency, report it
npm run openapi:export    # adds maximum 2147483647 to user_id, product_id, quantity of both purchase DTO schemas
```

No database change is needed. The dev server reloads by itself (HMR):
`curl -s -o /dev/null -w "%{http_code}\n" localhost:3030/purchases/count` must print `401`.

## 8. Verify with the companion project

In `../training-ta-playwright-api` use the local binaries: `npx` fails there with `EBADDEVENGINES` when the npm version
differs from its `devEngines`. Re-run failures with `--last-failed` (there is no `--failed`).

To reproduce what `./testAll.sh api` does, first run the client's DB init, which re-creates the old trigger. Inside
the dev container it needs `DB_HOST=db` (its default is `localhost`):

```bash
DB_HOST=db ./node_modules/.bin/ts-node ./utils/db/base/database-init.ts
./node_modules/.bin/playwright test --workers=1 tests/rest-api/nestjs.api.purchases.spec.ts --reporter=line
./node_modules/.bin/playwright test --workers=1 tests/rest-api --reporter=line
```

- The purchases spec must pass completely, the 23 `@server-bug` tests included.
- In the full REST run, three tests of `nestjs.api.openapi.contract.spec.ts` are expected to fail:
  `same schema CreatePurchaseDto`, `same schema UpdatePurchaseDto` and `whole document agrees with the server`,
  because the server spec now has the new maxima. Don't edit the contract yourself: tell the user, and offer to copy
  the server's `openapi.json` to the client's `contracts/openapi.json`, which makes them pass. Any other failure is a
  regression: fix it.

## Report

List the changed files, the unit test result, and the companion test result (before and after), including the
contract tests and whether the contract still has to be updated. Mention the behaviour changes: a PUT with
`product_id` still takes the product's current category and price (also when it is the same product), and
`quantity: null` / `product_id: null` on PUT are now 400. Do not commit unless the user asks.
