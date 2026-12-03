import { JwtService } from '@nestjs/jwt';
import { jwtConstants, jwtSettings } from '../../src/auth/constants';
import { EncryptionService } from '../encryption/encryption.service';

/**
 * Issue a long-lived access token for API_ACCESS_TOKEN in .env, signed like the tokens of POST /auth/login
 * (same secret, algorithm, issuer, audience and payload), but valid for jwtSettings.maxExpiresIn (about 3 months)
 * Run with: npx ts-node ./utils/auth/create-access-token.ts
 * The token is written to stdout, the expiry date to stderr
 */
function createAccessToken(): string {
  const username = new EncryptionService().decrypt(jwtConstants.API_USER);
  if (!username) {
    throw new Error('API_USER cannot be decrypted with SECRET_KEY');
  }
  // staffId 2, as in StaffService
  return new JwtService().sign(
    { sub: 2, username },
    {
      secret: jwtConstants.secret_key,
      algorithm: jwtSettings.algorithm,
      issuer: jwtSettings.issuer,
      audience: jwtSettings.audience,
      expiresIn: jwtSettings.maxExpiresIn,
    },
  );
}

if (require.main === module) {
  const token = createAccessToken();
  const { exp } = new JwtService().decode(token) as { exp: number };
  console.error(`✓ Access token valid until ${new Date(exp * 1000).toISOString()}`);
  console.log(token);
}
