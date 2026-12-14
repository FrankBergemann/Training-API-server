---
name: bugfix-products-entity
description: Fix the 22 server bugs of the Products entity (GET/PUT/DELETE /products/{id}, POST /products) that the companion client project ../training-ta-playwright-api detects with its @server-bug tests in tests/rest-api/nestjs.api.products.spec.ts - ids beyond the INTEGER range answered with 500 instead of 404, quantity beyond INTEGER and product_name/sku/category beyond their VARCHAR length answered with 500, empty category stored as null, null quantity/product_name/sku/price on PUT let through to the database, blank (whitespace-only) product names and skus accepted, and skus unique only case-sensitively. Use when asked to fix the products bugs, the @server-bug tests of the products entity, or the failing products tests of the Playwright API project.
---

# Fix the 22 server bugs of the Products entity

The companion project `../training-ta-playwright-api` tags tests that fail because of a server bug with `@server-bug`
and names the cause in an `issue` annotation. For the products entity there are 22 of them, all in
`tests/rest-api/nestjs.api.products.spec.ts`. This skill fixes the server so all 22 pass without breaking the others.

Do not change the companion project: its tests are the specification. Read its `issue` annotations first if anything
below no longer matches the code.

Templates for the new and rewritten files are in this skill's folder, `.claude/skills/bugfix-products-entity/`.

## The 22 bugs and their fixes

| Tests | Bug (expected answer) | Cause | Step |
|---|---|---|---|
| 3 | GET/PUT/DELETE `/products/2147483648` → 500 (expected 404 `Product with id N not found`) | `ParseIntPipe` accepts any integer, the database fails with 22003 | 1, 4 |
| 2 | POST/PUT `quantity: 2147483648` → 500 (expected 400 `quantity must not be greater than 2147483647`) | no `@Max` | 2 |
| 6 | POST/PUT `product_name` > 255, `sku` > 100, `category` > 100 characters → 500 (expected 400 `<field> must be shorter than or equal to <n> characters`) | no `@MaxLength` | 2 |
| 1 | POST with `category: ""` → stored as null (expected `""`) | `product.category \|\| null` in `createProduct()` | 5 |
| 1 | PUT `quantity: null` → 200 with quantity null (expected 400 `quantity must be an integer number`) | `@IsOptional()` lets null through | 2, 3 |
| 3 | PUT `product_name`/`sku`/`price: null` → 400 with the raw Postgres NOT NULL message (expected a validation message) | `PartialType` adds `@IsOptional()`, which lets null through | 3 |
| 4 | POST/PUT `product_name` or `sku` of only spaces → accepted (expected 400) | `@IsNotEmpty()` only rejects `""` | 2 |
| 2 | POST/PUT sku that differs from another product's sku only in case → accepted (expected 409) | `products_sku_key` compares case-sensitively | 6, 7 |

Behaviour that must not change (tested by passing tests): a POST without `quantity`/`category` stores `0`/`null`,
and PUT `{ category: null }` removes the category.

## Prerequisite

`src/common/validators/not-blank.validator.ts` (`@IsNotBlank()`) comes from the `bugfix-users-entity` skill. If it is
missing, copy it and its spec from `.claude/skills/bugfix-users-entity/` into `src/common/validators/` first.

## Steps

### 1. INTEGER range helper — `src/common/db/db-integer.ts`

Copy the templates `db-integer.ts` and `db-integer.spec.ts` to `src/common/db/`. They define `MIN_DB_INTEGER`,
`MAX_DB_INTEGER` (2147483647) and `isDbInteger(value)`.

### 2. Limits, blanks and non-null quantity — `src/products/dto/create-product.dto.ts`

Replace the file with the template `create-product.dto.ts`. Compared with the original it:

- exports `MAX_PRODUCT_NAME_LENGTH = 255`, `MAX_SKU_LENGTH = 100`, `MAX_CATEGORY_LENGTH = 100`, `MAX_QUANTITY`
- `product_name`, `sku`: adds `@IsNotBlank()` and `@MaxLength(...)`
- `quantity`: replaces `@IsOptional()` with `@ValidateIf((_object, value) => value !== undefined)` (left out is
  still fine, null is not) and adds `@Max(MAX_QUANTITY)`
- `category`: keeps `@IsOptional()` (null stays allowed) and adds `@MaxLength(MAX_CATEGORY_LENGTH)`

Keep the `price` decorators as they are.

### 3. Validate null on PUT — `src/products/dto/update-product.dto.ts`

```ts
// skipNullProperties: false makes only undefined fields optional: null is validated like any other value, so
// { product_name: null } gets a validation message instead of the NOT NULL error of the database.
// category stays nullable through its own @IsOptional() in CreateProductDto
export class UpdateProductDto extends PartialType(CreateProductDto, { skipNullProperties: false }) {}
```

`PartialType` from `@nestjs/swagger` supports this option (it then applies `ValidateIf(value !== undefined)` instead
of `IsOptional()`). class-validator skips a property if *any* conditional decorator says so, which is why `quantity`
needs step 2 as well, and why `category`'s own `@IsOptional()` keeps null allowed.

### 4. Unknown ids beyond the INTEGER range — `src/products/products.service.ts`

Import `isDbInteger` from `../common/db/db-integer`, then:

- `getProductById()`: `const product = isDbInteger(id) ? await getProductById(id) : null;`
- `deleteProductById()`: `if (!isDbInteger(id) || !await deleteProduct(id)) {`

`updateProductById()` already calls `this.getProductById(id)` before updating, so PUT is covered. Don't touch the
controller: ids that are not integers at all stay a 400 from `ParseIntPipe`.

### 5. Keep an empty category — `utils/db/base/crud-products.ts`

In `createProduct()`, in the `values` array of the INSERT:

```ts
product.quantity ?? 0,      // was: product.quantity || 0
product.category ?? null,   // was: product.category || null
```

### 6. Skus unique regardless of case — `utils/db/base/pg-database.ts`

In `createProductsTable()`, right after `await pool.query(query);`:

```ts
// Skus are unique regardless of case, products_sku_key only compares them case-sensitively
await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS products_sku_lower_key ON products (LOWER(sku));');
```

Keep `products_sku_key`. If creating the index fails with 23505, the table already holds skus that differ only in
case: tell the user and ask before deleting or changing any rows.

### 7. 409 message for the new index — `src/common/db/map-db-error.ts`

Add to `UNIQUE_CONSTRAINT_MESSAGES`:

```ts
products_sku_lower_key: (value) => `Product with sku ${value} already exists (ignoring case)`,
```

and in `map-db-error.spec.ts` the unique-violation row
`['products_sku_lower_key', 'lower((sku)::text)', 'fru-ban-001', 'Product with sku fru-ban-001 already exists (ignoring case)']`.
The 22001/22003 mapping from the users fix stays as a safety net.

### 8. Unit tests

- Copy the template `product-dto.validation.spec.ts` to `src/products/dto/`.
- In `src/products/products.service.spec.ts` add, at the end of the outer `describe`, a
  `describe.each([2147483648, -2147483649])` checking that `getProductById`, `updateProductById(id, { price: 1 })`
  and `deleteProductById` reject with `new NotFoundException(\`Product with id ${id} not found\`)`. No mock is needed:
  the database is never reached for these ids.

## 9. Verify the server

Commands run in the dev container (see the `devcontainer-run` skill; if `node` is on the PATH you already are inside
it, run them directly):

```bash
npx jest                  # all unit tests must pass
npm run lint
npm run openapi:export    # builds, and adds maxLength 255/100/100 and maximum 2147483647 to the products DTO schemas
npx ts-node ./utils/db/base/database-init.ts   # same as ./testAll.sh db: creates products_sku_lower_key, keeps rows
```

`npm run lint` may fail with `Cannot find package 'eslint-plugin-prettier'`: that is a missing dev dependency in the
container, not a code problem; report it and go on.

The dev server reloads by itself (HMR). Check it answers: `curl -s -o /dev/null -w "%{http_code}\n" localhost:3030/products/count`
must print `401` (running, token required).

## 10. Verify with the companion project

In `../training-ta-playwright-api` use the local binary: `npx playwright` fails there with `EBADDEVENGINES` when the
npm version differs from its `devEngines`. The option for re-running the failures is `--last-failed`, not `--failed`.

```bash
./node_modules/.bin/playwright test --workers=1 tests/rest-api/nestjs.api.products.spec.ts --reporter=line
./node_modules/.bin/playwright test --workers=1 tests/rest-api --reporter=line
```

- The products spec must pass completely, the 22 `@server-bug` tests included.
- In the full REST run, three tests of `nestjs.api.openapi.contract.spec.ts` are expected to fail:
  `same schema CreateProductDto`, `same schema UpdateProductDto` and `whole document agrees with the server`. They
  compare the client's `contracts/openapi.json` with the live server spec, which now has the new limits. Don't edit
  the contract yourself: tell the user, and offer to copy the server's `openapi.json` to the client's
  `contracts/openapi.json`, which makes them pass. Any other failure is a regression: fix it.

## Report

List the changed files, the unit test result, and the companion test result (before and after), including the
contract tests and whether the contract still has to be updated. Do not commit unless the user asks.
