import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';

import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User, RegisterRequest } from '@transaction-parser/shared-types';

describe('UsersController', () => {
  let controller: UsersController;
  let mockUsersService: jest.Mocked<UsersService>;

  const mockUser: User = {
    user_id: '123e4567-e89b-12d3-a456-426614174000',
    email: 'test@example.com',
    password_hash: 'hashedPassword123',
    created_at: new Date(),
  };

  beforeEach(async () => {
    const mockServiceMethods = {
      create: jest.fn(),
      findById: jest.fn(),
      findByEmail: jest.fn(),
      findByIdOrFail: jest.fn(),
      updatePassword: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockServiceMethods,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    mockUsersService = module.get(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const registerRequest: RegisterRequest = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should create a new user successfully', async () => {
      // Arrange
      mockUsersService.create.mockResolvedValue(mockUser);

      // Act
      const result = await controller.create(registerRequest);

      // Assert
      expect(mockUsersService.create).toHaveBeenCalledWith(registerRequest);
      expect(result).toEqual(mockUser);
    });

    it('should throw ConflictException when user already exists', async () => {
      // Arrange
      mockUsersService.create.mockRejectedValue(new ConflictException('User already exists'));

      // Act & Assert
      await expect(controller.create(registerRequest)).rejects.toThrow(ConflictException);
      expect(mockUsersService.create).toHaveBeenCalledWith(registerRequest);
    });

    it('should handle validation errors', async () => {
      // Arrange
      const invalidRequest = { email: 'invalid-email', password: '123' };
      mockUsersService.create.mockRejectedValue(new Error('Validation failed'));

      // Act & Assert
      await expect(controller.create(invalidRequest as any)).rejects.toThrow('Validation failed');
    });
  });

  describe('findById', () => {
    it('should return user when found', async () => {
      // Arrange
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      mockUsersService.findByIdOrFail.mockResolvedValue(mockUser);

      // Act
      const result = await controller.findById(userId);

      // Assert
      expect(mockUsersService.findByIdOrFail).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException when user not found', async () => {
      // Arrange
      const userId = 'nonexistent-id';
      mockUsersService.findByIdOrFail.mockRejectedValue(new NotFoundException('User not found'));

      // Act & Assert
      await expect(controller.findById(userId)).rejects.toThrow(NotFoundException);
      expect(mockUsersService.findByIdOrFail).toHaveBeenCalledWith(userId);
    });
  });

  describe('findByEmail', () => {
    it('should return user when found', async () => {
      // Arrange
      const email = 'test@example.com';
      mockUsersService.findByEmail.mockResolvedValue(mockUser);

      // Act
      const result = await controller.findByEmail(email);

      // Assert
      expect(mockUsersService.findByEmail).toHaveBeenCalledWith(email);
      expect(result).toEqual(mockUser);
    });

    it('should throw error when user not found', async () => {
      // Arrange
      const email = 'nonexistent@example.com';
      mockUsersService.findByEmail.mockResolvedValue(null);

      // Act & Assert
      await expect(controller.findByEmail(email)).rejects.toThrow('User not found');
      expect(mockUsersService.findByEmail).toHaveBeenCalledWith(email);
    });

    it('should handle invalid email format', async () => {
      // Arrange
      const invalidEmail = 'invalid-email';
      mockUsersService.findByEmail.mockRejectedValue(new Error('Invalid email format'));

      // Act & Assert
      await expect(controller.findByEmail(invalidEmail)).rejects.toThrow('Invalid email format');
    });
  });
});
