---
name: devcontainer-run
description: Run npm, npx, node, nest, jest or testAll.sh commands for this project inside the dev container, because Node.js is not installed on the Windows host. Use whenever a task needs to build, lint, test, start the app or run a utils/ script, or when the dev container must be started or checked.
---

# Run project commands in the dev container

Node.js, npm and the Nest CLI exist only inside the dev container (`.devcontainer/`), not on the Windows host.
Never run `npm`, `npx`, `node` or `nest` directly in the host shell: run them through `docker exec`.

## Container facts

- Compose project `training-nestjs_devcontainer`, service `api`. Find the container by its labels, not a fixed name:
  ```bash
  C=$(docker ps -q --filter label=com.docker.compose.project=training-nestjs_devcontainer --filter label=com.docker.compose.service=api)
  ```
  Shell variables do not persist between commands: set `C` in the same command that uses it.
- Port 3030 is also used by the sibling project's container (`nestjs-basic_devcontainer-api-1`). Only one can run at a time.
  If that one is running, ask the user before stopping it.
- Working directory inside the container: `/workspaces/training-nestjs` (the repo is bind-mounted, so host edits are visible immediately)
- `node_modules` lives in a named volume, not in the host folder
- The container's main process is `npm run start:dev` (webpack HMR watch on port 3030); its output is in `docker logs`

## 1. Make sure the container is running

```bash
docker ps -a --filter label=com.docker.compose.project=training-nestjs_devcontainer --format '{{.Names}}\t{{.Status}}'
```

If it is missing or exited, check the port 3030 note above first, then start it the same way VS Code does:

```bash
cd .devcontainer
docker network create common_network 2>/dev/null || true
docker build -f Dockerfile --target dev -t training-nestjs-dev ..
docker compose -p training-nestjs_devcontainer -f docker-compose.yml up -d
```

## 2. Run the command

```bash
C=$(docker ps -q --filter label=com.docker.compose.project=training-nestjs_devcontainer --filter label=com.docker.compose.service=api)
docker exec "$C" sh -c '<command>'
```

Common commands:

| Task | Command |
|---|---|
| Build | `npm run build` |
| Lint (fixes in place) | `npm run lint` |
| Unit tests | `npm test` |
| E2E tests | `npm run test:e2e` |
| Other test suites | `npm run test:connect`, `npm run test:access-token`, `npm run test:basic` |
| DB init / demo data | `./testAll.sh db`, `./testAll.sh fill-all-tables`, `./testAll.sh api` |
| Export OpenAPI spec | `npm run openapi:export` |

## 3. Check the running app

```bash
C=$(docker ps -aq --filter label=com.docker.compose.project=training-nestjs_devcontainer --filter label=com.docker.compose.service=api)
docker logs --tail 40 "$C"
```

If the app stops with `Environment variable ... is not set, see .env`, the secrets in `.env` are missing.
Tell the user, and offer to fill it with the `setup-env` skill. Never print, copy or invent `.env` values by hand.
