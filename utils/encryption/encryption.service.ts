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

// Run if executed directly
if (require.main === module) {
  const argv = process.argv.slice(2);
  let mode: 'encrypt' | 'decrypt' = 'decrypt';
  let data = '';

  if (argv.length === 0) {
    console.error('Usage: npx ts-node ./utils/encryption/encryption.service.ts [--encrypt|--decrypt] <data>');
    process.exit(1);
  }

  if (argv[0] === '--encrypt' || argv[0] === '-e') {
    mode = 'encrypt';
    data = argv[1] || '';
  } else if (argv[0] === '--decrypt' || argv[0] === '-d') {
    mode = 'decrypt';
    data = argv[1] || '';
  } else {
    data = argv[0];
  }

  main(data, mode)
    .then((res) => {
      if (res !== undefined) console.log(res);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

async function main(data: string, mode: 'encrypt' | 'decrypt' = 'decrypt'): Promise<string | void> {
  const encryptionService = new EncryptionService();
  if (!data) {
    console.error('No data provided');
    return;
  }
  if (mode === 'encrypt') {
    const out = encryptionService.encrypt(data);
//    console.log(out);
    return out;
  } else {
    const out = encryptionService.decrypt(data);
//    console.log(out);
    return out;
  }
}
