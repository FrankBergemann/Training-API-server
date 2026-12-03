// Compatibility check between crypto-js and the new EncryptionService (see SKILL.md, step 3).
// Copy next to encryption.service.ts, run with `npx ts-node`, then delete. Needs crypto-js still installed.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const CryptoJS = require('crypto-js');
import { EncryptionService } from './encryption.service';

const ENCRYPTED_ENV_VARS = ['API_USER', 'API_PASSWORD'];

const service = new EncryptionService();
const key = process.env.SECRET_KEY as string;
if (!key) throw new Error('SECRET_KEY is not set');

let ok = 0;
for (const text of ['frank', 'pässwörd €🙂', 'x'.repeat(100), '']) {
  if (service.decrypt(CryptoJS.AES.encrypt(text, key).toString()) !== text) throw new Error('CryptoJS -> new failed for ' + JSON.stringify(text));
  if (CryptoJS.AES.decrypt(service.encrypt(text), key).toString(CryptoJS.enc.Utf8) !== text) throw new Error('new -> CryptoJS failed for ' + JSON.stringify(text));
  ok++;
}
for (const name of ENCRYPTED_ENV_VARS) {
  const value = process.env[name];
  if (!value) throw new Error(name + ' is not set');
  const actual = service.decrypt(value);
  const expected = CryptoJS.AES.decrypt(value, key).toString(CryptoJS.enc.Utf8);
  if (!actual || actual !== expected) throw new Error(name + ' decrypts differently');
  ok++;
}
let rejected = 0;
for (let i = 0; i < 200; i++) {
  if (service.decrypt(CryptoJS.AES.encrypt('frank', 'other-key-' + i).toString()) === '') rejected++;
}
console.log('ok', ok, 'wrong-key rejected', rejected, '/200', 'garbage:', JSON.stringify(service.decrypt('not-encrypted')));
