import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

import { User } from '@transaction-parser/shared-types';

@Injectable()
export class UsersService {
  private readonly userServiceUrl: string;

  constructor(private configService: ConfigService) {
    this.userServiceUrl = this.configService.get('USER_SERVICE_URL', 'http://localhost:3001');
  }

  async getUserProfile(userId: string): Promise<Omit<User, 'password_hash'>> {
    try {
      const response = await axios.get(`${this.userServiceUrl}/users/${userId}`);
      const { password_hash, ...user } = response.data;
      return user;
    } catch (error) {
      throw error;
    }
  }
}
