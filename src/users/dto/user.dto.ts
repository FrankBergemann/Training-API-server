import { ApiProperty } from '@nestjs/swagger';

// Response body of a users table row
export class UserDto {
  id!: number;
  name!: string;
  email!: string;
  age!: number | null;
  status!: string;
  is_active!: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  created_at!: string;
}
