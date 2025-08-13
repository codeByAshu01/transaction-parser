import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

import { UsersModule } from '../src/users/users.module';
import { UsersService } from '../src/users/users.service';
import { User } from '../src/users/entities/user.entity';
import { RegisterRequest } from '@transaction-parser/shared-types';

describe('UsersService Integration', () => {
  let module: TestingModule;
  let usersService: UsersService;
  let userRepository: Repository<User>;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [User],
          synchronize: true,
          logging: false,
        }),
        UsersModule,
      ],
    }).compile();

    usersService = module.get<UsersService>(UsersService);
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  afterEach(async () => {
    // Clean up database after each test
    await userRepository.clear();
    await module.close();
  });

  describe('create', () => {
    const registerRequest: RegisterRequest = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should create a new user in database', async () => {
      // Act
      const createdUser = await usersService.create(registerRequest);

      // Assert
      expect(createdUser).toBeDefined();
      expect(createdUser.email).toBe(registerRequest.email);
      expect(createdUser.user_id).toBeDefined();
      expect(createdUser.created_at).toBeInstanceOf(Date);

      // Verify password was hashed
      const isPasswordValid = await bcrypt.compare(registerRequest.password, createdUser.password_hash);
      expect(isPasswordValid).toBe(true);

      // Verify user exists in database
      const userInDb = await userRepository.findOne({ where: { email: registerRequest.email } });
      expect(userInDb).toBeDefined();
      expect(userInDb?.email).toBe(registerRequest.email);
    });

    it('should throw ConflictException when creating duplicate user', async () => {
      // Arrange
      await usersService.create(registerRequest);

      // Act & Assert
      await expect(usersService.create(registerRequest)).rejects.toThrow(ConflictException);

      // Verify only one user exists
      const users = await userRepository.find();
      expect(users).toHaveLength(1);
    });

    it('should create multiple users with different emails', async () => {
      // Arrange
      const user1 = { email: 'user1@example.com', password: 'password123' };
      const user2 = { email: 'user2@example.com', password: 'password456' };

      // Act
      const createdUser1 = await usersService.create(user1);
      const createdUser2 = await usersService.create(user2);

      // Assert
      expect(createdUser1.email).toBe(user1.email);
      expect(createdUser2.email).toBe(user2.email);
      expect(createdUser1.user_id).not.toBe(createdUser2.user_id);

      // Verify both users exist in database
      const usersInDb = await userRepository.find();
      expect(usersInDb).toHaveLength(2);
    });
  });

  describe('findByEmail', () => {
    it('should find user by email', async () => {
      // Arrange
      const registerRequest: RegisterRequest = {
        email: 'test@example.com',
        password: 'password123',
      };
      const createdUser = await usersService.create(registerRequest);

      // Act
      const foundUser = await usersService.findByEmail(registerRequest.email);

      // Assert
      expect(foundUser).toBeDefined();
      expect(foundUser?.user_id).toBe(createdUser.user_id);
      expect(foundUser?.email).toBe(registerRequest.email);
    });

    it('should return null for non-existent email', async () => {
      // Act
      const foundUser = await usersService.findByEmail('nonexistent@example.com');

      // Assert
      expect(foundUser).toBeNull();
    });

    it('should be case sensitive for email lookup', async () => {
      // Arrange
      const registerRequest: RegisterRequest = {
        email: 'Test@Example.com',
        password: 'password123',
      };
      await usersService.create(registerRequest);

      // Act
      const foundUser = await usersService.findByEmail('test@example.com');

      // Assert
      expect(foundUser).toBeNull();
    });
  });

  describe('findById', () => {
    it('should find user by ID', async () => {
      // Arrange
      const registerRequest: RegisterRequest = {
        email: 'test@example.com',
        password: 'password123',
      };
      const createdUser = await usersService.create(registerRequest);

      // Act
      const foundUser = await usersService.findById(createdUser.user_id);

      // Assert
      expect(foundUser).toBeDefined();
      expect(foundUser?.user_id).toBe(createdUser.user_id);
      expect(foundUser?.email).toBe(registerRequest.email);
    });

    it('should return null for non-existent ID', async () => {
      // Act
      const foundUser = await usersService.findById('123e4567-e89b-12d3-a456-426614174000');

      // Assert
      expect(foundUser).toBeNull();
    });
  });

  describe('findByIdOrFail', () => {
    it('should find user by ID', async () => {
      // Arrange
      const registerRequest: RegisterRequest = {
        email: 'test@example.com',
        password: 'password123',
      };
      const createdUser = await usersService.create(registerRequest);

      // Act
      const foundUser = await usersService.findByIdOrFail(createdUser.user_id);

      // Assert
      expect(foundUser).toBeDefined();
      expect(foundUser.user_id).toBe(createdUser.user_id);
      expect(foundUser.email).toBe(registerRequest.email);
    });

    it('should throw NotFoundException for non-existent ID', async () => {
      // Act & Assert
      await expect(
        usersService.findByIdOrFail('123e4567-e89b-12d3-a456-426614174000')
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updatePassword', () => {
    it('should update user password', async () => {
      // Arrange
      const registerRequest: RegisterRequest = {
        email: 'test@example.com',
        password: 'oldPassword123',
      };
      const createdUser = await usersService.create(registerRequest);
      const newPassword = 'newPassword456';

      // Act
      await usersService.updatePassword(createdUser.user_id, newPassword);

      // Assert
      const updatedUser = await userRepository.findOne({ where: { user_id: createdUser.user_id } });
      expect(updatedUser).toBeDefined();

      // Verify old password no longer works
      const oldPasswordValid = await bcrypt.compare(registerRequest.password, updatedUser!.password_hash);
      expect(oldPasswordValid).toBe(false);

      // Verify new password works
      const newPasswordValid = await bcrypt.compare(newPassword, updatedUser!.password_hash);
      expect(newPasswordValid).toBe(true);
    });

    it('should handle password update for non-existent user', async () => {
      // Act & Assert
      await expect(
        usersService.updatePassword('123e4567-e89b-12d3-a456-426614174000', 'newPassword')
      ).rejects.toThrow();
    });
  });

  describe('database constraints', () => {
    it('should enforce unique email constraint', async () => {
      // Arrange
      const registerRequest: RegisterRequest = {
        email: 'test@example.com',
        password: 'password123',
      };

      // Act
      await usersService.create(registerRequest);

      // Try to create another user with same email directly in repository
      const duplicateUser = userRepository.create({
        email: 'test@example.com',
        password_hash: 'differentHash',
      });

      // Assert
      await expect(userRepository.save(duplicateUser)).rejects.toThrow();
    });

    it('should handle concurrent user creation', async () => {
      // Arrange
      const registerRequest: RegisterRequest = {
        email: 'test@example.com',
        password: 'password123',
      };

      // Act - Try to create same user concurrently
      const promises = [
        usersService.create(registerRequest),
        usersService.create(registerRequest),
      ];

      // Assert
      const results = await Promise.allSettled(promises);
      const successful = results.filter(r => r.status === 'fulfilled');
      const failed = results.filter(r => r.status === 'rejected');

      expect(successful).toHaveLength(1);
      expect(failed).toHaveLength(1);
      expect(failed[0].reason).toBeInstanceOf(ConflictException);
    });
  });
});
