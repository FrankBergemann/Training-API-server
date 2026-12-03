import { IsNotEmpty, IsString } from 'class-validator';

// Request body of POST /auth/login, both fields are AES-encrypted with SECRET_KEY
export class SignInDto {
  @IsString()
  @IsNotEmpty()
  readonly staffname!: string;

  @IsString()
  @IsNotEmpty()
  readonly password!: string;
}
