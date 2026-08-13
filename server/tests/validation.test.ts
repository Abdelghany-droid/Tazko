import { describe, it, expect } from 'vitest';
import {
  registerSchema,
  loginSchema,
  createTaskSchema,
  updateTaskSchema,
} from '../src/utils/validation';
import { AppError } from '../src/utils/errors';

describe('validation', () => {
  it('accepts valid registration', () => {
    const result = registerSchema.safeParse({
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Secret123',
      confirmPassword: 'Secret123',
    });
    expect(result.success).toBe(true);
  });

  it('rejects weak password', () => {
    const result = registerSchema.safeParse({
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      password: 'short',
      confirmPassword: 'short',
    });
    expect(result.success).toBe(false);
  });

  it('rejects mismatched passwords', () => {
    const result = registerSchema.safeParse({
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Secret123',
      confirmPassword: 'Secret124',
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid email', () => {
    const result = registerSchema.safeParse({
      fullName: 'Jane Doe',
      email: 'not-an-email',
      password: 'Secret123',
      confirmPassword: 'Secret123',
    });
    expect(result.success).toBe(false);
  });

  it('requires login credentials', () => {
    expect(loginSchema.safeParse({ emailOrUsername: '', password: 'x' }).success).toBe(false);
    expect(
      loginSchema.safeParse({ emailOrUsername: 'user@test.com', password: 'x' }).success,
    ).toBe(true);
  });

  it('rejects whitespace-only task title', () => {
    expect(createTaskSchema.safeParse({ title: '   ' }).success).toBe(false);
  });

  it('accepts valid task create/update', () => {
    expect(createTaskSchema.safeParse({ title: 'Buy milk', notes: '2%' }).success).toBe(true);
    expect(updateTaskSchema.safeParse({ completed: true }).success).toBe(true);
  });
});

describe('AppError', () => {
  it('stores status and code', () => {
    const err = new AppError(401, 'Unauthorized', 'UNAUTHORIZED');
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('UNAUTHORIZED');
    expect(err.message).toBe('Unauthorized');
  });
});
