---
name: setup-env
description: Create the project's root .env if it is missing, or fill the entries that still hold placeholders like <...>, with generated secrets (SECRET_KEY, SECRET_TOKEN), the staff user's credentials encrypted with SECRET_KEY (API_USER, API_PASSWORD), a JWT access token signed with SECRET_TOKEN (API_ACCESS_TOKEN), API_HOST / API_PORT, and the logging settings of the API server and the utils/ scripts (LOG_LEVEL, LOG_CONTEXTS, LOG_FILE, LOG_FILE_MAX_MB; default: errors, warnings and info). Use when asked to set up, create, generate, fill or initialize .env, or when the app stops with "Environment variable ... is not set, see .env" or "cannot be decrypted with SECRET_KEY".
---

# Set up .env

The script `setup-env.ts` (next to this file) does all the work with the project's own code:

| Entry | Value |
|---|---|
| `SECRET_KEY` | 32 random hex characters |
| `API_USER` | username of the sole staff user, encrypted with `SECRET_KEY` by `utils/encryption/encryption.service.ts` |
| `API_PASSWORD` | password of that user, encrypted the same way |
| `SECRET_TOKEN` | 32 random hex characters |
| `API_ACCESS_TOKEN` | JWT signed with `SECRET_TOKEN` by `utils/auth/create-access-token.ts` (HS256, issuer `nestjs-basic`, audience `supermarket-api`, valid 90 days) |
| `API_HOST` | `localhost` |
| `API_PORT` | `3030` |
| `LOG_LEVEL` | `error,warn,info`: errors, warnings and `info`: what the API did (create / update / delete, sign-ins, the startup line) and what the DB scripts report. Without `info` the scripts run silently. A single level (`fatal`, `error`, `warn`, `info`, `log`, `debug`, `verbose`) means that level and all more severe ones |
| `LOG_CONTEXTS` | empty: no restriction (it only filters `debug` / `verbose` messages, by class name or `utils/` area such as `db`) |
| `LOG_FILE` | `nestjs-app.log` |
| `LOG_FILE_MAX_MB` | `10` |

The `LOG_*` entries are not secret. They are read by the server's logger (`utils/logging/custom.logger.ts`) and by the
logger of the `utils/` scripts (`utils/logging/debug.ts`); their meaning is described in the README section "Logging"
and in the `logging-concept` skill.

The layout it writes (hard-coded in the script, in this order, after the comment line):

```
# Sensitive data for application configuration. Need to be kept secret. Encrypted values are base64-encoded.
SECRET_KEY=<random string with at least 32 characters>
API_USER=<encrypted username of nestjs admin user>
API_PASSWORD=<encrypted password>
SECRET_TOKEN=<random string with at least 32 characters>
API_ACCESS_TOKEN=<access token>
API_HOST=localhost
API_PORT=3030

# Logging of the API server and the utils/ scripts (see README "Logging"): errors, warnings and info messages.
LOG_LEVEL=error,warn,info
LOG_CONTEXTS=
LOG_FILE=nestjs-app.log
LOG_FILE_MAX_MB=10
```

## Rules the script follows

- `.env` missing: it is created with all entries above.
- `.env` present: only entries that are missing, empty or a placeholder `<...>` are generated. Real values are kept,
  as are comments and any other variables (e.g. `DB_PASSWORD`).
- Entries that depend on each other stay consistent:
  - new `SECRET_KEY` → `API_USER` and `API_PASSWORD` are encrypted again
  - existing `API_USER` / `API_PASSWORD` that do not decrypt with `SECRET_KEY` → regenerated, with a warning
  - new `SECRET_TOKEN`, another username, or an expired or invalid token → new `API_ACCESS_TOKEN`
- `LOG_*` entries: missing ones are added with the defaults above, as a block with its comment line after the
  secrets. Existing values are kept, an empty one too (`LOG_FILE=` means "no log file"), only a placeholder `<...>`
  is replaced, so an older `LOG_LEVEL=error,warn` stays as it is: point out to the user that the DB scripts then run
  silently, and that `info` should be added by hand. To change the log level, edit `.env` by hand (e.g.
  `LOG_LEVEL=debug`) and restart the app.
- `--force` regenerates everything except plaintext given with `--user` / `--password`, and resets the `LOG_*`
  entries to their defaults.
- Ends with a self-check: credentials decrypt with `SECRET_KEY`, and the token verifies with `SECRET_TOKEN` under the
  same algorithm, issuer and audience as `AuthGuard`.
- It never prints a secret, only which entries were generated or kept.

## Steps

1. **Pick the credentials.** The staff user's plaintext name and password are not stored in the code: `StaffService`
   decrypts `API_USER` / `API_PASSWORD` at startup. Use these sources in order:
   - a username or password the user gave in the request → pass it with `--user` / `--password`
   - existing real `API_USER` / `API_PASSWORD` that decrypt with the existing `SECRET_KEY` → kept automatically
   - otherwise the defaults: username `staff` (the name the tests use), and a random 32-character password.
     Clients log in with the *encrypted* values from `.env`, so nobody needs to know the plaintext password.
     It can be shown later with `npx ts-node utils/encryption/encryption.service.ts --decrypt "<API_PASSWORD>"`
     (with `SECRET_KEY` set). Only run that if the user asks for it.
   Do not ask the user unless they want specific credentials.

2. **Run the script** from the project root. Node.js is only in the dev container, so use the
   `devcontainer-run` skill to make sure the container is running, then:
   ```bash
   C=$(docker ps -q --filter label=com.docker.compose.project=training-nestjs_devcontainer --filter label=com.docker.compose.service=api)
   docker exec "$C" sh -c 'npx ts-node .claude/skills/setup-env/setup-env.ts'
   # options: --user <name>  --password <pw>  --force  --file <path, default .env>
   ```
   On a host with Node.js and `node_modules`, run the same `npx ts-node ...` command directly.
   Do not name the option `--env-file`: Node 20+ treats that as its own flag.

3. **Report** the script's summary (generated or kept per entry, token expiry) to the user. Never print, `cat` or
   copy `.env` values into the conversation.

4. **Restart the app** so it reads the new values: the dev container's `npm run start:dev` loads `.env` only at
   startup (`docker restart "$C"`, then check `docker logs --tail 40 "$C"`). Tell the user that tokens issued before
   a new `SECRET_TOKEN` stop working, and that clients such as the Playwright project need the new
   `API_USER`, `API_PASSWORD` and `API_ACCESS_TOKEN`.

`.env` is in `.gitignore`. Never commit it, and do not commit anything else unless the user asks.

## If it fails

- `... not found. Run from the project root ...`: wrong working directory, or the project lacks the files below.
- `utils/auth/create-access-token.ts failed`: the secrets are already written, `API_ACCESS_TOKEN` is still the
  placeholder. Fix the cause shown (often missing `node_modules`: run `npm install` in the container) and run the
  script again: it fills only the token.

## Applying the skill to another project

The skill works in any project with the same auth layout as this one, for example a fresh clone of this repository,
a fork, or a sibling project derived from it. Such a project has no `.env`, because `.env` is git-ignored.

**Requirements of the target project**

- `utils/encryption/encryption.service.ts`, exporting `EncryptionService` with `encrypt(data)` / `decrypt(data)`,
  which reads `SECRET_KEY` from `process.env` when it is constructed
- `utils/auth/create-access-token.ts`, which reads the `.env` values via `src/auth/constants.ts` and prints the token
  as the last line of stdout
- `src/auth/constants.ts` with the same `jwtSettings` (HS256, `nestjs-basic`, `supermarket-api`)
- dependencies `@nestjs/jwt`, `@dotenvx/dotenvx`, `ts-node`, `typescript` installed (`npm install`)

The script checks the first three files and stops if one is missing.

**Install the skill**

1. Copy the folder: `.claude/skills/setup-env/` (both `SKILL.md` and `setup-env.ts`) to
   `<other-project>/.claude/skills/setup-env/`. The script imports `../../../utils/encryption/encryption.service`,
   so it must sit exactly three levels below the project root. Do not install it in `~/.claude/skills/`.
2. If the other project has a different dev container, adapt step 2: replace the compose project label
   `training-nestjs_devcontainer` with the other project's (see its `.devcontainer/`), or run `npx ts-node` directly if
   Node.js is installed on the host. Also copy the `devcontainer-run` skill if the project should have it.
3. If the other project uses another host, port, header comment, issuer or audience, change the constants at the top
   of `setup-env.ts` (`HEADER`, `KEYS`, `FIXED`, `DEFAULT_USER`, `JWT_CHECK`) and the table above.
4. Open Claude Code in the other project and ask "set up the .env" (or type `/setup-env`).

**Without Claude Code**, the script works on its own from the target project's root:
```bash
npx ts-node .claude/skills/setup-env/setup-env.ts [--user <name>] [--password <pw>]
```

**A project with a different layout** (other paths, other encryption or token code) is not covered. The script stops
at the file check. Adapt the imports in `setup-env.ts` and the token command in its `spawnSync` call to that project's
own encryption and token code, rather than adding a second implementation.
