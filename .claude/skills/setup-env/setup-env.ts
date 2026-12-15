/**
 * Creates the project's .env, or fills the entries that still hold placeholders like <...>.
 * Also adds the logging settings of the API server (LOG_*) with their defaults, if they are missing.
 * Uses the project's own code: utils/encryption/encryption.service.ts for API_USER / API_PASSWORD and
 * utils/auth/create-access-token.ts for API_ACCESS_TOKEN.
 *
 * Run from the project root (inside the dev container):
 *   npx ts-node .claude/skills/setup-env/setup-env.ts [--user <name>] [--password <pw>] [--force] [--file <path>]
 *
 * Never prints a secret: stdout lists only which entries were generated or kept.
 */
import { randomBytes } from 'crypto';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { spawnSync } from 'child_process';
import { JwtService } from '@nestjs/jwt';
import { EncryptionService } from '../../../utils/encryption/encryption.service';

// ---- Hard-coded .env layout of this project -------------------------------------------------------------------
const HEADER = '# Sensitive data for application configuration. Need to be kept secret. Encrypted values are base64-encoded.';
const KEYS = ['SECRET_KEY', 'API_USER', 'API_PASSWORD', 'SECRET_TOKEN', 'API_ACCESS_TOKEN', 'API_HOST', 'API_PORT'] as const;
type Key = (typeof KEYS)[number];
const FIXED: Partial<Record<Key, string>> = { API_HOST: 'localhost', API_PORT: '3030' };
const DEFAULT_USER = 'staff';
// Same values as jwtSettings in src/auth/constants.ts, used only for the final self-check
const JWT_CHECK = { algorithms: ['HS256' as const], issuer: 'nestjs-basic', audience: 'supermarket-api' };
// Logging of the API server and the utils/ scripts (utils/logging/custom.logger.ts, utils/logging/debug.ts), written
// as its own block after the secrets. Defaults: errors, warnings and info (the API's changes and sign-ins, the results
// the DB scripts report). Existing values are kept, an empty value too (LOG_FILE= means: no log file).
const LOG_HEADER = '# Logging of the API server and the utils/ scripts (see README "Logging"): errors, warnings and info messages.';
const LOG_DEFAULTS = { LOG_LEVEL: 'error,warn,info', LOG_CONTEXTS: '', LOG_FILE: 'nestjs-app.log', LOG_FILE_MAX_MB: '10' } as const;
type LogKey = keyof typeof LOG_DEFAULTS;
const LOG_KEYS = Object.keys(LOG_DEFAULTS) as LogKey[];
// ---------------------------------------------------------------------------------------------------------------

const PROJECT_FILES = ['utils/encryption/encryption.service.ts', 'utils/auth/create-access-token.ts', 'src/auth/constants.ts'];

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const opts: { user?: string; password?: string; force: boolean; envFile: string } = { force: false, envFile: '.env' };
  for (let i = 0; i < args.length; i++) {
    const next = () => args[++i] ?? fail(`missing value after ${args[i - 1]}`);
    switch (args[i]) {
      case '--user': opts.user = next(); break;
      case '--password': opts.password = next(); break;
      case '--file': opts.envFile = next(); break;
      case '--force': opts.force = true; break;
      default: fail(`unknown argument ${args[i]}`);
    }
  }
  return opts;
}

// 32 characters, hex encoded random bytes
const randomHash = () => randomBytes(16).toString('hex');
const isPlaceholder = (v: string | undefined) => v === undefined || v.trim() === '' || /^<.*>$/.test(v.trim());

type EnvKey = Key | LogKey;
const ALL_KEYS: readonly string[] = [...KEYS, ...LOG_KEYS];

function readEnv(path: string): { lines: string[]; values: Partial<Record<EnvKey, string>> } {
  if (!existsSync(path)) return { lines: [], values: {} };
  const lines = readFileSync(path, 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
  const values: Partial<Record<EnvKey, string>> = {};
  for (const line of lines) {
    const m = /^\s*([A-Z_][A-Z0-9_]*)\s*=(.*)$/.exec(line);
    if (m && ALL_KEYS.includes(m[1])) values[m[1] as EnvKey] = m[2].trim();
  }
  return { lines, values };
}

// Rewrites the known keys in place, keeps every other line (comments, extra variables), appends missing keys:
// secrets at the end of the file, missing LOG_* keys as a block with its comment (or after the existing LOG_* keys' block)
function writeEnv(path: string, lines: string[], values: Record<EnvKey, string>) {
  const out = lines.length ? [...lines] : [HEADER];
  const seen = new Set<string>();
  for (let i = 0; i < out.length; i++) {
    const m = /^\s*([A-Z_][A-Z0-9_]*)\s*=/.exec(out[i]);
    if (m && ALL_KEYS.includes(m[1])) {
      out[i] = `${m[1]}=${values[m[1] as EnvKey]}`;
      seen.add(m[1]);
    }
  }
  const missingSecrets = KEYS.filter((key) => !seen.has(key)).map((key) => `${key}=${values[key]}`);
  const lastSecret = out.reduce((last, line, i) => ((KEYS as readonly string[]).includes(line.split('=')[0]) ? i : last), -1);
  out.splice(lastSecret >= 0 ? lastSecret + 1 : out.length, 0, ...missingSecrets);
  const missingLog = LOG_KEYS.filter((key) => !seen.has(key)).map((key) => `${key}=${values[key]}`);
  if (missingLog.length) {
    if (LOG_KEYS.some((key) => seen.has(key))) out.push(...missingLog);
    else out.push('', LOG_HEADER, ...missingLog);
  }
  writeFileSync(path, out.join('\n') + '\n', { encoding: 'utf8', mode: 0o600 });
}

function encryptWith(secretKey: string, data: string): string {
  process.env.SECRET_KEY = secretKey; // EncryptionService reads SECRET_KEY when it is constructed
  return new EncryptionService().encrypt(data);
}
function decryptWith(secretKey: string, data: string): string {
  process.env.SECRET_KEY = secretKey;
  return new EncryptionService().decrypt(data);
}

function tokenIsUsable(token: string, secretToken: string, username: string): boolean {
  try {
    const payload = new JwtService().verify(token, { secret: secretToken, ...JWT_CHECK }) as { username?: string };
    return payload.username === username;
  } catch {
    return false;
  }
}

function main() {
  const opts = parseArgs();
  for (const f of PROJECT_FILES) {
    if (!existsSync(f)) fail(`${f} not found. Run from the project root of a project with this layout (see SKILL.md).`);
  }
  const envPath = resolve(opts.envFile);
  const { lines, values: old } = readEnv(envPath);
  const keep = (k: Key) => !opts.force && !isPlaceholder(old[k]);
  const v = {} as Record<EnvKey, string>;
  const report: string[] = [];
  const note = (k: Key, what: string) => report.push(`  ${k.padEnd(17)} ${what}`);

  // SECRET_KEY
  const keyKept = keep('SECRET_KEY');
  v.SECRET_KEY = keyKept ? old.SECRET_KEY! : randomHash();
  note('SECRET_KEY', keyKept ? 'kept' : 'generated (32 random hex chars)');

  // API_USER / API_PASSWORD: plaintext from the arguments, else from the existing values (if they decrypt with
  // the kept SECRET_KEY), else the defaults. Re-encrypted whenever SECRET_KEY or the plaintext changes.
  const oldUser = keyKept && keep('API_USER') ? decryptWith(v.SECRET_KEY, old.API_USER!) : '';
  const oldPass = keyKept && keep('API_PASSWORD') ? decryptWith(v.SECRET_KEY, old.API_PASSWORD!) : '';
  if (keyKept && keep('API_USER') && !oldUser) console.error('! API_USER does not decrypt with SECRET_KEY, regenerating it');
  if (keyKept && keep('API_PASSWORD') && !oldPass) console.error('! API_PASSWORD does not decrypt with SECRET_KEY, regenerating it');
  const user = opts.user ?? (oldUser || DEFAULT_USER);
  const pass = opts.password ?? (oldPass || randomHash());
  if (oldUser && user === oldUser) { v.API_USER = old.API_USER!; note('API_USER', 'kept'); }
  else { v.API_USER = encryptWith(v.SECRET_KEY, user); note('API_USER', `encrypted with SECRET_KEY (${opts.user ? 'given' : 'default'} username)`); }
  if (oldPass && pass === oldPass) { v.API_PASSWORD = old.API_PASSWORD!; note('API_PASSWORD', 'kept'); }
  else { v.API_PASSWORD = encryptWith(v.SECRET_KEY, pass); note('API_PASSWORD', `encrypted with SECRET_KEY (${opts.password ? 'given' : 'random 32 hex chars'})`); }

  // SECRET_TOKEN
  const tokenSecretKept = keep('SECRET_TOKEN');
  v.SECRET_TOKEN = tokenSecretKept ? old.SECRET_TOKEN! : randomHash();
  note('SECRET_TOKEN', tokenSecretKept ? 'kept' : 'generated (32 random hex chars)');

  // API_HOST / API_PORT: hard-coded values of this project, existing real values are kept
  for (const k of ['API_HOST', 'API_PORT'] as const) {
    v[k] = keep(k) ? old[k]! : FIXED[k]!;
    note(k, keep(k) ? 'kept' : `set to ${FIXED[k]}`);
  }

  // LOG_*: not secret, existing values are kept (an empty one too), missing or <...> ones get the defaults
  const logReport: string[] = [];
  for (const k of LOG_KEYS) {
    const logKept = !opts.force && old[k] !== undefined && !/^<.*>$/.test(old[k]!);
    v[k] = logKept ? old[k]! : LOG_DEFAULTS[k];
    logReport.push(`  ${k.padEnd(17)} ${logKept ? 'kept' : `set to '${LOG_DEFAULTS[k]}'`}`);
  }

  // API_ACCESS_TOKEN: kept only if it still verifies with SECRET_TOKEN and names the same user
  const tokenKept = keep('API_ACCESS_TOKEN') && tokenIsUsable(old.API_ACCESS_TOKEN!, v.SECRET_TOKEN, user);
  v.API_ACCESS_TOKEN = tokenKept ? old.API_ACCESS_TOKEN! : '<access token>';

  writeEnv(envPath, lines, v);

  if (!tokenKept) {
    // Issued by the project's own utility, with the new values passed in explicitly
    // (dotenvx does not override variables that are already set)
    const res = spawnSync('npx', ['ts-node', 'utils/auth/create-access-token.ts'], {
      env: { ...process.env, ...v },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    });
    const token = res.stdout?.trim().split('\n').pop() ?? '';
    if (res.status !== 0 || !token) {
      fail(`utils/auth/create-access-token.ts failed, API_ACCESS_TOKEN left as placeholder:\n${res.stderr}`);
    }
    v.API_ACCESS_TOKEN = token;
    writeEnv(envPath, readEnv(envPath).lines, v);
    const expiry = /valid until (\S+)/.exec(res.stderr ?? '')?.[1];
    note('API_ACCESS_TOKEN', `issued by utils/auth/create-access-token.ts${expiry ? `, valid until ${expiry}` : ''}`);
  } else {
    note('API_ACCESS_TOKEN', 'kept (still valid)');
  }

  // Self-check: the values round-trip and the token passes the same checks as AuthGuard
  if (decryptWith(v.SECRET_KEY, v.API_USER) !== user || decryptWith(v.SECRET_KEY, v.API_PASSWORD) !== pass) {
    fail('self-check failed: API_USER / API_PASSWORD do not decrypt to the intended values');
  }
  if (!tokenIsUsable(v.API_ACCESS_TOKEN, v.SECRET_TOKEN, user)) fail('self-check failed: API_ACCESS_TOKEN does not verify');

  console.log(`${lines.length ? 'Updated' : 'Created'} ${envPath}`);
  console.log([...report, ...logReport].join('\n'));
  console.log('✓ Self-check passed: credentials decrypt with SECRET_KEY, token verifies with SECRET_TOKEN');
}

main();
