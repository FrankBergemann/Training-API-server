// Response body of GET /auth/profile, the payload of the JWT
export class ProfileDto {
  /** staff id */
  sub!: number;
  username!: string;
  /** issuer, always training-nestjs */
  iss!: string;
  /** audience, always supermarket-api */
  aud!: string;
  /** issued at, seconds since epoch */
  iat!: number;
  /** expires at, seconds since epoch */
  exp!: number;
}
