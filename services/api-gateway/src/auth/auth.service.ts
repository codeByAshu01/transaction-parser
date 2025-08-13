import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import axios from 'axios';

import { LoginRequest, LoginResponse, RegisterRequest, RegisterResponse } from '@transaction-parser/shared-types';

@Injectable()
export class AuthService {
  private readonly userServiceUrl: string;

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {
    this.userServiceUrl = this.configService.get('USER_SERVICE_URL', 'http://localhost:3001');
  }

  async validateUser(email: string, password: string): Promise<any> {
    try {
      const response = await axios.get(`${this.userServiceUrl}/users/email/${email}`);
      const user = response.data;

      if (user && await bcrypt.compare(password, user.password_hash)) {
        const { password_hash, ...result } = user;
        return result;
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  async login(loginRequest: LoginRequest): Promise<LoginResponse> {
    const user = await this.validateUser(loginRequest.email, loginRequest.password);
    
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { email: user.email, sub: user.user_id };
    
    return {
      accessToken: this.jwtService.sign(payload),
      refreshToken: this.jwtService.sign(payload, { expiresIn: '7d' }),
      user,
    };
  }

  async register(registerRequest: RegisterRequest): Promise<RegisterResponse> {
    try {
      const response = await axios.post(`${this.userServiceUrl}/users`, registerRequest);
      const { password_hash, ...user } = response.data;
      return { user };
    } catch (error) {
      if (error.response?.status === 409) {
        throw new UnauthorizedException('User already exists');
      }
      throw error;
    }
  }
}
