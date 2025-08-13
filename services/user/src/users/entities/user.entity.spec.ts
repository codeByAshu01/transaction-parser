import { validate } from 'class-validator';
import { User } from './user.entity';

describe('User Entity', () => {
  describe('validation', () => {
    it('should pass validation with valid data', async () => {
      // Arrange
      const user = new User();
      user.email = 'test@example.com';
      user.password_hash = 'hashedPassword123';

      // Act
      const errors = await validate(user);

      // Assert
      expect(errors).toHaveLength(0);
    });

    it('should fail validation with invalid email', async () => {
      // Arrange
      const user = new User();
      user.email = 'invalid-email';
      user.password_hash = 'hashedPassword123';

      // Act
      const errors = await validate(user);

      // Assert
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isEmail).toBeDefined();
    });

    it('should fail validation with empty email', async () => {
      // Arrange
      const user = new User();
      user.email = '';
      user.password_hash = 'hashedPassword123';

      // Act
      const errors = await validate(user);

      // Assert
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation with empty password hash', async () => {
      // Arrange
      const user = new User();
      user.email = 'test@example.com';
      user.password_hash = '';

      // Act
      const errors = await validate(user);

      // Assert
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation with short password hash', async () => {
      // Arrange
      const user = new User();
      user.email = 'test@example.com';
      user.password_hash = '123';

      // Act
      const errors = await validate(user);

      // Assert
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.minLength).toBeDefined();
    });

    it('should fail validation with missing required fields', async () => {
      // Arrange
      const user = new User();

      // Act
      const errors = await validate(user);

      // Assert
      expect(errors).toHaveLength(2); // email and password_hash
      expect(errors.some(e => e.property === 'email')).toBe(true);
      expect(errors.some(e => e.property === 'password_hash')).toBe(true);
    });
  });

  describe('entity properties', () => {
    it('should accept valid property assignments', () => {
      // Arrange
      const user = new User();
      const testDate = new Date();

      // Act
      user.user_id = '123e4567-e89b-12d3-a456-426614174000';
      user.email = 'test@example.com';
      user.password_hash = 'hashedPassword123';
      user.created_at = testDate;

      // Assert
      expect(user.user_id).toBe('123e4567-e89b-12d3-a456-426614174000');
      expect(user.email).toBe('test@example.com');
      expect(user.password_hash).toBe('hashedPassword123');
      expect(user.created_at).toBe(testDate);
    });

    it('should have undefined properties when not initialized', () => {
      // Arrange & Act
      const user = new User();

      // Assert
      expect(user.user_id).toBeUndefined();
      expect(user.email).toBeUndefined();
      expect(user.password_hash).toBeUndefined();
      expect(user.created_at).toBeUndefined();
    });
  });

  describe('email validation patterns', () => {
    const validEmails = [
      'test@example.com',
      'user.name@domain.co.uk',
      'user+tag@example.org',
      '123@numbers.com',
      'user@subdomain.example.com',
    ];

    const invalidEmails = [
      'invalid-email',
      '@example.com',
      'user@',
      'user@.com',
      'user..name@example.com',
      'user@example..com',
    ];

    it.each(validEmails)('should accept valid email: %s', async (email) => {
      // Arrange
      const user = new User();
      user.email = email;
      user.password_hash = 'hashedPassword123';

      // Act
      const errors = await validate(user);

      // Assert
      expect(errors).toHaveLength(0);
    });

    it.each(invalidEmails)('should reject invalid email: %s', async (email) => {
      // Arrange
      const user = new User();
      user.email = email;
      user.password_hash = 'hashedPassword123';

      // Act
      const errors = await validate(user);

      // Assert
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isEmail).toBeDefined();
    });
  });

  describe('password hash validation', () => {
    it('should accept password hash with minimum length', async () => {
      // Arrange
      const user = new User();
      user.email = 'test@example.com';
      user.password_hash = '123456'; // Minimum 6 characters

      // Act
      const errors = await validate(user);

      // Assert
      expect(errors).toHaveLength(0);
    });

    it('should accept long password hash', async () => {
      // Arrange
      const user = new User();
      user.email = 'test@example.com';
      user.password_hash = 'a'.repeat(100); // Long password hash

      // Act
      const errors = await validate(user);

      // Assert
      expect(errors).toHaveLength(0);
    });
  });
});
