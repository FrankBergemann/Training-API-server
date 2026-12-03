import '@dotenvx/dotenvx/config';

// Fail at startup instead of at the first login or token check
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is not set, see .env`);
  }
  return value;
}

// SECRET_KEY is read by EncryptionService, it decrypts API_USER, API_PASSWORD and the login credentials
requireEnv('SECRET_KEY');

export const jwtConstants = {
  secret_key: requireEnv('SECRET_TOKEN'),
  API_USER: requireEnv('API_USER'),
  API_PASSWORD: requireEnv('API_PASSWORD'),
};

// Fixed on the server, never taken from the token: the guard rejects tokens with any other algorithm, issuer or audience
export const jwtSettings = {
  algorithm: 'HS256' as const,
  issuer: 'training-nestjs',
  audience: 'supermarket-api',
  // Lifetime of the tokens issued by POST /auth/login
  loginExpiresIn: '1h' as const,
  // Lifetime of long-lived tokens like API_ACCESS_TOKEN in .env (utils/auth/create-access-token.ts), about 3 months.
  // The guard also rejects tokens issued longer ago than this, even if they carry a later exp or none at all
  maxExpiresIn: '90d' as const,
};
