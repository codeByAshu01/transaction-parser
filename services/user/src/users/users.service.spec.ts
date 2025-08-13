import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

import { UsersService } from './users.service';
import { User } from './entities/user.entity';
import { RegisterRequest } from '@transaction-parser/shared-types';

describe('UsersService', () => {
  let service: UsersService;
  let mockRepository: jest.Mocked<Repository<User>>;

  const mockUser: User = {
    user_id: '123e4567-e89b-12d3-a456-426614174000',
    email: 'test@example.com',
    password_hash: 'hashedPassword123',
    created_at: new Date(),
  };

  beforeEach(async () => {
    const mockRepositoryMethods = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: mockRepositoryMethods,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    mockRepository = module.get(getRepositoryToken(User));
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
      const hashedPassword = 'hashedPassword123';
      const createdUser = { ...mockUser, password_hash: hashedPassword };
      
      jest.spyOn(bcrypt, 'hash').mockResolvedValue(hashedPassword as never);
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockReturnValue(createdUser);
      mockRepository.save.mockResolvedValue(createdUser);

      // Act
      const result = await service.create(registerRequest);

      // Assert
      expect(bcrypt.hash).toHaveBeenCalledWith(registerRequest.password, 10);
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { email: registerRequest.email } });
      expect(mockRepository.create).toHaveBeenCalledWith({
        email: registerRequest.email,
        password_hash: hashedPassword,
      });
      expect(mockRepository.save).toHaveBeenCalledWith(createdUser);
      expect(result).toEqual(createdUser);
    });

    it('should throw ConflictException if user already exists', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValue(mockUser);

      // Act & Assert
      await expect(service.create(registerRequest)).rejects.toThrow(ConflictException);
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { email: registerRequest.email } });
      expect(mockRepository.create).not.toHaveBeenCalled();
      expect(mockRepository.save).not.toHaveBeenCalled();
    });

    it('should handle bcrypt hashing errors', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValue(null);
      (jest.spyOn(bcrypt, 'hash') as jest.SpyInstance).mockRejectedValue(new Error('Hashing failed'));

      // Act & Assert
      await expect(service.create(registerRequest)).rejects.toThrow('Hashing failed');
    });
  });

  describe('findByEmail', () => {
    it('should return user when found', async () => {
      // Arrange
      const email = 'test@example.com';
      mockRepository.findOne.mockResolvedValue(mockUser);

      // Act
      const result = await service.findByEmail(email);

      // Assert
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { email } });
      expect(result).toEqual(mockUser);
    });

    it('should return null when user not found', async () => {
      // Arrange
      const email = 'nonexistent@example.com';
      mockRepository.findOne.mockResolvedValue(null);

      // Act
      const result = await service.findByEmail(email);

      // Assert
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { email } });
      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('should return user when found', async () => {
      // Arrange
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      mockRepository.findOne.mockResolvedValue(mockUser);

      // Act
      const result = await service.findById(userId);

      // Assert
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { user_id: userId } });
      expect(result).toEqual(mockUser);
    });

    it('should return null when user not found', async () => {
      // Arrange
      const userId = 'nonexistent-id';
      mockRepository.findOne.mockResolvedValue(null);

      // Act
      const result = await service.findById(userId);

      // Assert
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { user_id: userId } });
      expect(result).toBeNull();
    });
  });

  describe('findByIdOrFail', () => {
    it('should return user when found', async () => {
      // Arrange
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      mockRepository.findOne.mockResolvedValue(mockUser);

      // Act
      const result = await service.findByIdOrFail(userId);

      // Assert
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { user_id: userId } });
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException when user not found', async () => {
      // Arrange
      const userId = 'nonexistent-id';
      mockRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findByIdOrFail(userId)).rejects.toThrow(NotFoundException);
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { user_id: userId } });
    });
  });

  describe('updatePassword', () => {
    it('should update password successfully', async () => {
      // Arrange
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const newPassword = 'newPassword123';
      const hashedPassword = 'newHashedPassword123';
      
      jest.spyOn(bcrypt, 'hash').mockResolvedValue(hashedPassword as never);
      mockRepository.update.mockResolvedValue({ affected: 1 } as any);

      // Act
      await service.updatePassword(userId, newPassword);

      // Assert
      expect(bcrypt.hash).toHaveBeenCalledWith(newPassword, 10);
      expect(mockRepository.update).toHaveBeenCalledWith(userId, { password_hash: hashedPassword });
    });

    it('should handle bcrypt hashing errors', async () => {
      // Arrange
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const newPassword = 'newPassword123';
      
      (jest.spyOn(bcrypt, 'hash') as jest.SpyInstance).mockRejectedValue(new Error('Hashing failed'));

      // Act & Assert
      await expect(service.updatePassword(userId, newPassword)).rejects.toThrow('Hashing failed');
      expect(mockRepository.update).not.toHaveBeenCalled();
    });
  });
});
