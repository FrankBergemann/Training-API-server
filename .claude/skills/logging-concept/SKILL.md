---
name: logging-concept
description: Introduce, check or follow the project's logging concept in a NestJS project. The API server logs with AppLogger (Nest's Logger plus info()) through a CustomLogger that writes level and context to the console and a rotating log file. The utils/ scripts log with the leveled logger(area) of utils/logging/debug.ts (same concept as ../playwright-course). Both share the levels error, warn, info, log, debug and the settings LOG_LEVEL, LOG_CONTEXTS, LOG_FILE, LOG_FILE_MAX_MB; TEST_DEBUG or ./testAll.sh --debug adds debug output of utils/ areas. Use when asked to introduce, migrate to or check this logging, to add the info level, to replace an old file-only CustomLogger (fs.appendFileSync to nestjs-app.log, injected as a provider) or a debugLog-only debug.ts, to add logging to new code, or to explain how logging works or how to see more or less output.
---

# Logging concept

One set of levels and settings, two loggers:

| Code | Logger | Output |
|---|---|---|
| NestJS server (`src/`) | `new AppLogger(<Class>.name)`, forwarded to `CustomLogger` (`utils/logging/custom.logger.ts`) | console + log file, with level and context (class name) |
| `utils/` scripts and helpers | `logger(area)` from `utils/logging/debug.ts` (same concept as `../playwright-course/utils/logging/debug.ts`) | console (`[area]` prefix, none for `info`) + the same log file. Inside the server: forwarded to `CustomLogger` with the area as context |

Levels, most severe first (the server also knows `fatal` and `verbose`):

| Level | Server | utils/ scripts |
|---|---|---|
| `error` | unexpected failures, with stack trace | errors |
| `warn` | rejected requests (failed sign-in, missing token) | warnings |
| `info` | what the API did: create / update / delete, successful sign-ins, the startup line | what a script reports to its user: progress and results |
| `log` | Nest's own lifecycle messages (modules, routes) | other informational messages |
| `debug` | reads, DTOs, query results | details, data dumps (opt-in per area) |

`info` is not a Nest level: `CustomLogger.info()` adds it between `warn` and `log`, and `AppLogger.info()` falls back
to `log` behind other loggers (e.g. Nest's `TestingLogger` in unit tests).

Settings (environment or `.env`; the environment wins):

| Variable | Code default | `.env` (setup-env skill) | Meaning |
|---|---|---|---|
| `LOG_LEVEL` | `log` | `error,warn,info` | most detailed level (a single level means it and all more severe ones), or a list of exactly the levels |
| `LOG_CONTEXTS` | all | empty | class names / areas whose `debug` (and `verbose`) messages are output |
| `LOG_FILE` | `nestjs-app.log` | `nestjs-app.log` | log file of server and scripts; empty: console only. jest runs don't write it from `utils/` |
| `LOG_FILE_MAX_MB` | `10` | `10` | beyond this size the file is renamed to `<LOG_FILE>.1` |

`TEST_DEBUG=db` / `all` (set by `./testAll.sh --debug[=db]`) also enables the `debug` output of `utils/` areas in
scripts. It has no effect inside the server.

Reference files next to this SKILL.md: `custom.logger.ts`, `debug.ts` (the implementation), `custom-logger.spec.ts`,
`area-logger.spec.ts` (their unit tests). `check-logging.sh` finds code that breaks the rules below; `to-logger.js`
converts the console output of `utils/` code to `logger(area)`.

Do not commit anything. Leave committing to the user.

## Rules for code

Server classes (controllers, services, guards, filters):

```ts
import { AppLogger } from '../../utils/logging/custom.logger';
private readonly logger = new AppLogger(ProductsService.name);   // a field, never a constructor parameter
this.logger.info(`Delete product ${id}`);
```

- Never `new Logger(...)` from `@nestjs/common` (it has no `info`), never inject or provide `CustomLogger`.
  Only `src/main.ts` creates it: `NestFactory.create(AppModule, { logger: new CustomLogger() })`.
- No file names or class names in messages: the context shows them.
- Choose the level by the table above. Changes and sign-ins log only the identifier at `info`, details at `debug`.
- `error` with the stack as 2nd argument: ``this.logger.error(`X failed: ${err.message}`, err.stack)``.
  Never pass the Error object itself as 2nd argument: Nest would treat it as the context.
- Objects: `JSON.stringify(dto)` inside a template string, never `'...' + dto` (prints `[object Object]`).
- Never log passwords, tokens or decrypted secrets. Personal data such as e-mails belongs only in `debug`.

`utils/` code:

```ts
import { logger } from '../../logging/debug';
const log = logger('db');
log.info('✅ Database initialization complete!');   // a script's progress and results
log.debug('User 1:', user1);                         // details
log.error('✗ Error creating user:', error);
```

- No direct `console.log / warn / error`: that output would bypass `LOG_LEVEL` and `LOG_FILE`. Exceptions are command
  line tools whose stdout is their result for other programs (`utils/auth/create-access-token.ts` prints the token
  that the `setup-env` script reads, `utils/encryption/encryption.service.ts`).
- Library helpers (e.g. `utils/db/base/crud-*.ts`, which also run inside the server) use `debug` for progress and
  data, `error` / `warn` for failures. Command scripts use `info` for what they report.
- A new area must be added to the list in the header of `debug.ts` and to the README.

Unit tests need no logger mock: `Test.createTestingModule(...).compile()` installs Nest's `TestingLogger`, which
prints only errors. To assert on log calls, spy on the prototypes: `jest.spyOn(Logger.prototype, 'warn')`,
`jest.spyOn(AppLogger.prototype, 'info')`.

## Check a project

```bash
bash .claude/skills/logging-concept/check-logging.sh
```

It lists findings per rule and exits with 1 if there are any. Fix them as described in the rules, then run it again.

## Introduce the concept, or update an older state of it

Possible starting points (run `check-logging.sh` first to see which one applies):
- **Old file-only logger**: `utils/logging/custom.logger.ts` overrides `log/error/warn/debug` with
  `fs.appendFileSync('nestjs-app.log', ...)`, it is provided in every module and injected into the classes, messages
  carry prefixes like `'products.controller.ts: ...'`. Often there are also `utils/logging/logger.service.ts` and
  `std.logger.tss`. Do all steps.
- **Concept without `info`**: classes use `new Logger(<Class>.name)`, `debug.ts` has only `debugLog(area)`, `utils/`
  still has `console.*` calls. Do steps 1, 2 (startup line), 4 (`AppLogger`, choose `info`), 5, 6, 7 and 8.

Run npm / npx / jest as the project requires (in this project's family: inside the dev container, see the
`devcontainer-run` skill). Run the unit tests once before changing anything, to know the baseline.

1. **Logger files**
   - Copy `custom.logger.ts` and `debug.ts` from this folder into `utils/logging/`, replacing older versions.
   - Delete `logger.service.ts` and `std.logger.tss` after checking with grep that nothing imports them.
   - Copy `custom-logger.spec.ts` and `area-logger.spec.ts` to a folder under the jest `rootDir` (here `src/common/`)
     and fix their import paths.
   - Adapt the areas list in the header of `debug.ts` to the project.
2. **`src/main.ts`**
   - Create the logger in `bootstrap()`, before `NestFactory.create`, so `.env` (loaded through the `AppModule` imports) is already read.
   - After `listen`, log the settings: ``new AppLogger('Bootstrap').info(`Listening on port ${port}; logging: ${logger.describe()}`)``.
   - With webpack HMR, also call `logger.close()` in `module.hot.dispose`, after `await app.close()`.
3. **Modules**: remove `CustomLogger` from every `providers` array and its import.
4. **Classes**: each gets the `new AppLogger(<Class>.name)` field, replacing a `private logger: CustomLogger`
   constructor parameter or a `new Logger(...)` field. Drop `Logger` from the `@nestjs/common` import if it is unused.
   - A class that created a service by hand because of the logger (`this.service = new UsersService(logger)`) gets the service injected instead.
   - Rewrite every message by the rules above: drop the file prefix, choose the level, stringify objects, pass `error.stack`.
   - In `catch` blocks that turn every failure into a 401, log an expected `UnauthorizedException` as `warn` and anything else as `error` with its stack.
5. **Tests**: remove `CustomLogger` providers and logger mocks from the specs. Tests that asserted on a mock logger
   spy on `Logger.prototype` and `AppLogger.prototype` (for `info`) instead.
6. **utils/**: convert with the script, from the project root:
   ```bash
   node .claude/skills/logging-concept/to-logger.js library db utils/db/base/crud-*.ts utils/db/base/pg-database.ts
   node .claude/skills/logging-concept/to-logger.js script db utils/db/base/database-init.ts utils/db/commands/*.ts
   ```
   - `library`: `console.log` → `log.debug`. `script`: `console.log` → `log.info`, data dumps with 2+ arguments
     (`'User 1:', user1`) → `log.debug`. Both: `console.warn` / `console.error` → `log.warn` / `log.error`, and an
     older `debugLog` setup is upgraded to `logger(area)`.
   - Leave out command line tools whose stdout is their result (see the rules).
   - Review the diff of the `script` run: two-argument calls that are results rather than data go back to `log.info`.
   - `console.*` calls inside `/* ... */` blocks are not converted (the script works on the syntax tree); leave them.
7. **`testAll.sh`**: accept `--debug` (sets `TEST_DEBUG=all`) and `--debug=<areas>` before the command, as `testAll.sh` of this project does.
8. **`.env` and docs**
   - Add or update the `LOG_*` settings in `.env` through the `setup-env` skill, which owns the layout of `.env`: its
     script writes them as a block after the secrets, with `LOG_LEVEL=error,warn,info`. Without `info` the DB
     scripts run silently. An existing `.env` keeps its values: tell the user if its `LOG_LEVEL` lacks `info`.
   - Add or update the Logging section of the README (see this project's README).
   - Use only made-up names in examples, never real user names from `.env` or the logs.

## Verify

1. `check-logging.sh` reports nothing.
2. Unit tests, lint and type check pass.
   - Pre-existing type errors in `test/` are not caused by this change. Note them, don't fix them unasked.
3. Start a second instance next to the dev server without touching the running one.
   - `nest build` has `deleteOutDir` and would delete the running server's `dist/`, so use ts-node:
     ```bash
     PORT=3031 LOG_LEVEL=error,warn,info,debug LOG_CONTEXTS=db LOG_FILE=<scratch dir>/app.log npx ts-node src/main.ts
     ```
   - Send a few requests with the bearer token from `.env` (without printing it). A create followed by a delete of
     the same record leaves the data as it was.
   - In the file, expect `INFO [Bootstrap] Listening on port 3031; ...`, `INFO [ProductsController] Create product ...`,
     `DEBUG [db] ✓ Product created: ...` (forwarded from the CRUD helper), `WARN [AuthService] Sign-in rejected: ...`
     for a failed login, and no `LOG [RouterExplorer] ...` lines.
   - Stop the instance by its PID. Don't use `pkill -f` with a pattern that also matches your own shell.
4. Run the e2e tests, and `./testAll.sh db` three ways: as is (only the `info` lines without prefix), with
   `--debug=db` (also `[db]` lines), and with `LOG_LEVEL=error,warn npx ts-node utils/db/base/database-init.ts` (silent).
5. Tell the user that the running dev server picks up a changed `main.ts` only after a restart, and that the existing
   `nestjs-app.log` keeps its old lines (it is renamed to `.1` once it exceeds `LOG_FILE_MAX_MB`).
