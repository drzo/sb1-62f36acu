import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserService } from '../../src/services/user.service.js';

// Mock dependencies
vi.mock('bcryptjs');
vi.mock('jsonwebtoken');
vi.mock('../../src/config/database.js', () => {
  return {
    default: {
      transaction: vi.fn(() => ({
        commit: vi.fn(),
        rollback: vi.fn()
      })),
      select: vi.fn(() => ({
        where: vi.fn(() => ({
          first: vi.fn(() => Promise.resolve({ id: 'test-id', email: 'test@example.com', password: 'hashed-password' }))
        })),
        join: vi.fn(() => ({
          where: vi.fn(() => ({
            select: vi.fn(() => Promise.resolve([]))
          }))
        }))
      })),
      where: vi.fn(() => ({
        first: vi.fn(() => Promise.resolve({ id: 'test-id', email: 'test@example.com', password: 'hashed-password' })),
        update: vi.fn(() => Promise.resolve([{ id: 'test-id' }]))
      }))
    }
  };
});

// Mock environment variables
process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1h';

describe('UserService - Authentication', () => {
  let userService;
  
  beforeEach(() => {
    userService = new UserService();
    
    // Reset mocks
    vi.resetAllMocks();
    
    // Set up bcrypt mock
    bcryptjs.compare.mockResolvedValue(true);
    
    // Set up JWT mock
    jwt.sign.mockReturnValue('test-token');
  });
  
  it('should authenticate with valid credentials', async () => {
    // Act
    const result = await userService.authenticate('test@example.com', 'password');
    
    // Assert
    expect(result).toBeDefined();
    expect(result.token).toBe('test-token');
    expect(result.user).toBeDefined();
    expect(result.user.email).toBe('test@example.com');
    expect(bcryptjs.compare).toHaveBeenCalledWith('password', 'hashed-password');
    expect(jwt.sign).toHaveBeenCalled();
  });
  
  it('should return null with invalid password', async () => {
    // Set up bcrypt to return false (password mismatch)
    bcryptjs.compare.mockResolvedValue(false);
    
    // Act
    const result = await userService.authenticate('test@example.com', 'wrong-password');
    
    // Assert
    expect(result).toBeNull();
    expect(bcryptjs.compare).toHaveBeenCalledWith('wrong-password', 'hashed-password');
    expect(jwt.sign).not.toHaveBeenCalled();
  });
  
  it('should return null with non-existent user', async () => {
    // Override the mock to return null (user not found)
    const db = await import('../../src/config/database.js');
    db.default.where.mockImplementationOnce(() => ({
      first: vi.fn(() => Promise.resolve(null))
    }));
    
    // Act
    const result = await userService.authenticate('nonexistent@example.com', 'password');
    
    // Assert
    expect(result).toBeNull();
    expect(bcryptjs.compare).not.toHaveBeenCalled();
    expect(jwt.sign).not.toHaveBeenCalled();
  });
});