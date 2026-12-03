# Multi-stage NestJS image for this project.
#   dev   - development image used by .devcontainer (built by initializeCommand in devcontainer.json)
#   build - compiles the app into a single webpack bundle (dist/main.js)
#   prod  - slim runtime image, the default target:
#             docker build -f .devcontainer/Dockerfile -t training-nestjs .
#             docker run --env-file .env -p 3030:3030 --network common_network training-nestjs
# The build context is the repository root; excluded files are listed in ./Dockerfile.dockerignore
# (BuildKit picks up <Dockerfile>.dockerignore next to the Dockerfile instead of <context>/.dockerignore).
ARG NODE_VERSION=24
# npm major version installed over the one bundled with the Node image
ARG NPM_VERSION=12

### Development image
# Source code is not baked in: it is bind-mounted by .devcontainer/docker-compose.yml,
# and node_modules lives in a named volume that is populated on first start.
FROM node:${NODE_VERSION}-bookworm AS dev

# Nest CLI available globally (nest generate / build / start) in the container terminal
ARG NEST_CLI_VERSION=11
ARG NPM_VERSION
RUN npm install -g npm@${NPM_VERSION} \
    && npm install -g @nestjs/cli@${NEST_CLI_VERSION} \
    && npm cache clean --force

ENV NODE_ENV=development

WORKDIR /workspaces/training-nestjs

EXPOSE 3030

# Install dependencies into the node_modules volume if it is still empty, then start the HMR dev server.
# `npm ci` needs package-lock.json; without one, fall back to `npm install` (which regenerates it).
CMD ["sh", "-c", "if [ ! -x node_modules/.bin/nest ]; then if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi || exit 1; fi; exec npm run start:dev"]

### Build stage
FROM node:${NODE_VERSION}-bookworm AS build

ARG NPM_VERSION
RUN npm install -g npm@${NPM_VERSION}

WORKDIR /app

# Copy lockfiles first for better layer caching
COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Webpack bundles src/ together with utils/ into dist/main.js; then drop dev dependencies
RUN npx nest build --webpack \
    && npm prune --omit=dev

### Production image
FROM node:${NODE_VERSION}-bookworm-slim AS prod

ENV NODE_ENV=production

WORKDIR /app

COPY --from=build --chown=node:node /app/package*.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist

# The app writes nestjs-app.log into its working directory
RUN chown node:node /app
USER node

EXPOSE 3030

# Secrets from .env are not baked in; pass them at runtime (e.g. --env-file .env)
CMD ["node", "dist/main.js"]
