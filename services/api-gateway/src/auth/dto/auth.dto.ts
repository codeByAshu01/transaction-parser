import { ApiProperty } from '@nestjs/swagger';
import { LoginRequest, LoginResponse, RegisterRequest, RegisterResponse, User } from '@transaction-parser/shared-types';

export class LoginRequestDto implements LoginRequest {
  @ApiProperty({ example: 'user@example.com', description: 'User email' })
  email: string;

  @ApiProperty({ example: 'password123', description: 'User password' })
  password: string;
}

export class LoginResponseDto implements LoginResponse {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...', description: 'JWT access token' })
  accessToken: string;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...', description: 'JWT refresh token' })
  refreshToken: string;

  @ApiProperty({ 
    example: {
      user_id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'user@example.com',
      created_at: new Date()
    }, 
    description: 'User information' 
  })
  user: Omit<User, 'password_hash'>;
}

export class RegisterRequestDto implements RegisterRequest {
  @ApiProperty({ example: 'user@example.com', description: 'User email' })
  email: string;

  @ApiProperty({ example: 'password123', description: 'User password' })
  password: string;
}

export class RegisterResponseDto implements RegisterResponse {
  @ApiProperty({ 
    example: {
      user_id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'user@example.com',
      created_at: new Date()
    }, 
    description: 'User information' 
  })
  user: Omit<User, 'password_hash'>;
}
