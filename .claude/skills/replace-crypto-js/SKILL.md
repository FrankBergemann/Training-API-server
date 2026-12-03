---
name: replace-crypto-js
description: Replace the unmaintained crypto-js package with Node's built-in crypto module in a NestJS project whose EncryptionService uses CryptoJS.AES with a passphrase (SECRET_KEY), keeping the ciphertext format compatible so existing encrypted values and clients keep working. Use when asked to remove, replace or migrate away from crypto-js / CryptoJS.
---

# Replace crypto-js with Node's built-in crypto (format-compatible)

The project encrypts values with `CryptoJS.AES.encrypt(data, passphrase)`. Existing ciphertexts live outside the code
(e.g. `API_USER` / `API_PASSWORD` in `.env`), and clients may send ciphertext to the API (e.g. `/auth/login`). So the
replacement **must produce and accept exactly the same format**, otherwise logins and startup break.

CryptoJS with a passphrase writes the OpenSSL `Salted__` format:
`base64("Salted__" + 8-byte random salt + AES-256-CBC/PKCS7 ciphertext)`, key (32 bytes) and IV (16 bytes) derived
from passphrase + salt with EVP_BytesToKey (MD5, 1 iteration). This is reproduced below with `crypto` only.

Do not commit anything. Leave committing to the user.

## 1. Check that it applies

```bash
grep -rniE "crypto-?js|CryptoJS" --include=*.ts --include=*.js --include=package.json . --exclude-dir=node_modules --exclude-dir=dist
```

- No hits: tell the user the project does not use crypto-js and stop.
- Read every file with a hit, and every caller of the encryption service
  (`grep -rn "EncryptionService\|\.encrypt(\|\.decrypt(" --include=*.ts . --exclude-dir=node_modules --exclude-dir=dist`).
- Confirm the usage is `CryptoJS.AES.encrypt(string, passphraseString)` and
  `CryptoJS.AES.decrypt(...).toString(CryptoJS.enc.Utf8)`. If the code uses anything else (an explicit key/IV
  `WordArray`, another mode, other CryptoJS functions such as `SHA256`, `HmacSHA256`, `PBKDF2`), this recipe does not
  cover it: stop and tell the user what you found and what a replacement would involve.
- Note how callers handle a failed decrypt. CryptoJS returns `''` for a wrong key (sometimes it throws
  "Malformed UTF-8"). The new code returns `''` for every failure, so check that callers reject `''` (e.g. a
  `StaffService` constructor that throws when `API_USER`/`API_PASSWORD` decrypt to an empty string, an `AuthService`
  that rejects empty name/password). If a caller relies on a throw instead, point it out to the user.

## 2. Replace the implementation

In the encryption service (usually `utils/encryption/encryption.service.ts`), replace the `crypto-js` import and the
`EncryptionService` class with the code below. Keep everything else in the file (e.g. a `require.main === module`
CLI block) unchanged. Keep the class name, method names and signatures so callers need no change. If the project
reads the secret from a different env var than `SECRET_KEY`, or loads env differently than `@dotenvx/dotenvx/config`,
keep what the project does.

```ts
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import '@dotenvx/dotenvx/config';
import { Injectable } from '@nestjs/common';

// Ciphertexts use the OpenSSL "Salted__" format, as written by `openssl enc -aes-256-cbc -md md5 -base64`
// and formerly by CryptoJS.AES with a passphrase: base64("Salted__" + 8 byte salt + AES-256-CBC ciphertext),
// key and IV derived from passphrase and salt with EVP_BytesToKey (MD5, one round).
// Kept for compatibility with the encrypted values in .env and the login credentials sent by clients.
const SALTED_PREFIX = Buffer.from('Salted__', 'utf8');
const SALT_LENGTH = 8;
const KEY_LENGTH = 32;
const IV_LENGTH = 16;

function evpBytesToKey(passphrase: Buffer, salt: Buffer): { key: Buffer; iv: Buffer } {
    const blocks: Buffer[] = [];
    let block = Buffer.alloc(0);
    let length = 0;
    while (length < KEY_LENGTH + IV_LENGTH) {
        block = createHash('md5').update(Buffer.concat([block, passphrase, salt])).digest();
        blocks.push(block);
        length += block.length;
    }
    const derived = Buffer.concat(blocks);
    return { key: derived.subarray(0, KEY_LENGTH), iv: derived.subarray(KEY_LENGTH, KEY_LENGTH + IV_LENGTH) };
}

@Injectable()
export class EncryptionService {

    private readonly secretKey: Buffer = Buffer.from(process.env.SECRET_KEY ?? '', 'utf8');

    encrypt(data: string): string {
        const salt = randomBytes(SALT_LENGTH);
        const { key, iv } = evpBytesToKey(this.secretKey, salt);
        const cipher = createCipheriv('aes-256-cbc', key, iv);
        const encrypted = Buffer.concat([cipher.update(data, 'utf8'), cipher.final()]);
        return Buffer.concat([SALTED_PREFIX, salt, encrypted]).toString('base64');
    }

    // Returns an empty string if data is not valid ciphertext or was encrypted with another SECRET_KEY
    decrypt(data: string): string {
        try {
            const raw = Buffer.from(data, 'base64');
            if (raw.length <= SALTED_PREFIX.length + SALT_LENGTH || !raw.subarray(0, SALTED_PREFIX.length).equals(SALTED_PREFIX)) {
                return '';
            }
            const salt = raw.subarray(SALTED_PREFIX.length, SALTED_PREFIX.length + SALT_LENGTH);
            const { key, iv } = evpBytesToKey(this.secretKey, salt);
            const decipher = createDecipheriv('aes-256-cbc', key, iv);
            const decrypted = Buffer.concat([decipher.update(raw.subarray(SALTED_PREFIX.length + SALT_LENGTH)), decipher.final()]);
            // fatal: reject bytes that are not valid UTF-8, a sign of a wrong key that passed the padding check
            return new TextDecoder('utf-8', { fatal: true }).decode(decrypted);
        } catch {
            return '';
        }
    }
}
```

Also clean up leftovers elsewhere: commented-out `crypto-js` imports or `CryptoJS.*` calls (e.g. in
`utils/encryption/getDecryptedValue.ts`), and comments that name CryptoJS (e.g. "CryptoJS returns an empty string"
in `src/auth/staff/staff.service.spec.ts` becomes "EncryptionService.decrypt returns an empty string").

## 3. Verify compatibility BEFORE uninstalling crypto-js

crypto-js must still be installed for this step. Copy [compat-check.ts](compat-check.ts) into the **same folder as the
encryption service** (ts-node in these projects cannot resolve imports from a script outside the project), adjust its
import if the service file has another name, run it from the project root, then delete it:

```bash
cp <this skill folder>/compat-check.ts utils/encryption/zz-compat-check.ts
npx ts-node utils/encryption/zz-compat-check.ts
rm utils/encryption/zz-compat-check.ts
```

Expected last line: `ok 6 wrong-key rejected 200 /200 garbage: ""`. It checks, against crypto-js itself:
CryptoJS ciphertext decrypts with the new code and vice versa (ASCII, Unicode, long, empty); the real encrypted
`API_USER`/`API_PASSWORD` from the environment decrypt to the same values as with CryptoJS; wrong keys and
non-ciphertext give `''`. If the project uses other encrypted env vars, add them to the list in the script. If any
check fails, stop and report it; do not uninstall crypto-js.

## 4. Remove the dependency, build, test

```bash
npm uninstall crypto-js          # also @types/crypto-js if it is in devDependencies
grep -rn "crypto-js\|CryptoJS" --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git . # only package-lock leftovers are acceptable; there should be none
npx tsc --noEmit -p tsconfig.json
npm test
```

If the encryption service has a CLI block, also check a round trip:
`npx ts-node utils/encryption/encryption.service.ts -e hello` then `-d <output>` must print `hello`.

For `tsc` errors, check whether they are in files you changed. Report errors in untouched files as already existing
rather than fixing them. Run e2e tests (`npm run test:e2e`) only if the user wants it: they need the app's database.

## 5. Report to the user

- Files changed, and that `crypto-js` is removed from `package.json` / `package-lock.json` (mention if the lock file
  already had uncommitted changes before you started: `git status` at the start).
- That the ciphertext format is unchanged, so `.env` values and clients keep working, with the compat-check result.
- Test and build results, including errors that were already there.
- The remaining weakness: the format derives the key from SECRET_KEY with a single MD5 round (EVP_BytesToKey), which
  is weak by today's standards. Offer a follow-up: scrypt + AES-256-GCM for new values with fallback decryption of
  the old format, which requires re-encrypting the `.env` values and changing how clients encrypt login credentials.
