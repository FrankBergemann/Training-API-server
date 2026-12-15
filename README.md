<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

This project contains a basic nestjs API server implementation serving as an API (mock) for the fellow Playwright test automation project https://github.com/FrankBergemann/playwright-course.

The project has taken the [Nest](https://github.com/nestjs/nest) framework TypeScript starter repository as a basis. CRUD operations for a single entity "users" has been added to it, serving as test object for the fellow project mentioned above. The devcontainer technology is utilized here to dockerize the API server.

So far, the offered CRUD operations on users are freely accessible without authorization.  Introducing authorization was attempted via nestjs Guard entity, see https://github.com/FrankBergemann/nestjs-api. This, however, caused dockization to fail on the application. Further investigation is required here which is part of my todo list.

## Prerequisites for this project

- docker desktop
- Node.js
- npm
- dockerized postgress DB from fellow project https://github.com/FrankBergemann/playwright-course up-and-running
- Basic knowledge of JavaScript/TypeScript and devcontainer technology

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

### Further test script

```bash
$ ./testAll.sh [--debug[=area,...]] [db|api|del-all-rows|fill-all-tables]
```
options:
- db (default): test connectivity to the postgres DB and initialize it.
- api: initialize the DB, fill the tables and test the CRUD operations of the nestjs API server (e2e tests)
- del-all-rows: delete all rows from the tables
- fill-all-tables: initialize the DB and fill the tables
- --debug: also show the debug output of the DB scripts (all areas); --debug=db: only of the listed areas (see Logging)

## Logging

The API server and the scripts under `utils/` share one set of levels and settings.

| Code | Logger | Output |
|---|---|---|
| API server (`src/`) | `private readonly logger = new AppLogger(ProductsService.name)` (`utils/logging/custom.logger.ts`) | console and log file, with level and context (class name) |
| `utils/` scripts and helpers | `const log = logger('db')` (`utils/logging/debug.ts`) | console (`[db]` prefix, none for `info`) and the same log file; inside the server forwarded to its logger with context `db` |

Levels, most severe first:

| Level | API server | `utils/` scripts |
|---|---|---|
| `error` | unexpected failures, with stack trace | errors |
| `warn` | rejected requests (failed sign-in, missing or invalid token) | warnings |
| `info` | what the API did: create / update / delete, successful sign-ins, the startup line | progress and results of a script |
| `log` | Nest's own lifecycle messages (modules, routes) | other informational messages |
| `debug` | reads, request bodies, query results | details and data dumps |

Settings, in the environment or in `.env` (the environment wins; the `setup-env` skill writes them to `.env`):

| Variable | Default in code | `.env` | Meaning |
|---|---|---|---|
| `LOG_LEVEL` | `log` | `error,warn,info` | most detailed level to output (a single level means it and all more severe ones), or a comma-separated list of exactly the levels |
| `LOG_CONTEXTS` | all | empty | class names or `utils/` areas whose `debug` messages are output, e.g. `ProductsService,db` |
| `LOG_FILE` | `nestjs-app.log` | `nestjs-app.log` | log file of the server and the scripts; empty: console only. Unit and e2e tests don't write it from `utils/` |
| `LOG_FILE_MAX_MB` | `10` | `10` | beyond this size the file is renamed to `<LOG_FILE>.1` and a new one is started |

Examples:

```bash
# the server with debug output of the products classes and the DB helpers
$ LOG_LEVEL=debug LOG_CONTEXTS=ProductsController,ProductsService,db npm run start:dev

# a DB script with its data dumps
$ ./testAll.sh --debug=db db

# a DB script without any output except errors and warnings
$ LOG_LEVEL=error,warn npx ts-node utils/db/base/database-init.ts
```

A line of the log file:

```
2026-01-01T10:00:00.000Z    INFO [ProductsController] Delete product 42
```

Areas of `utils/` in use: `db` (`utils/db/base`, `utils/db/commands`). A new area must be added to the header of
`utils/logging/debug.ts` and here. Don't use `console.*` in `utils/`, except in command line tools whose output is
read by other programs (`utils/auth/create-access-token.ts`, `utils/encryption/encryption.service.ts`).

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
