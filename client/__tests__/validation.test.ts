import {
  isValidEmail,
  validateLogin,
  validatePassword,
  validateRegister,
  validateTaskTitle,
} from '../src/utils/validation';

describe('client validation', () => {
  it('validates email format', () => {
    expect(isValidEmail('a@b.com')).toBe(true);
    expect(isValidEmail('bad')).toBe(false);
  });

  it('validates login fields', () => {
    expect(validateLogin('', 'x')).toBeTruthy();
    expect(validateLogin('user', '')).toBeTruthy();
    expect(validateLogin('user', 'secret')).toBeNull();
  });

  it('enforces password strength', () => {
    expect(validatePassword('short')).toBeTruthy();
    expect(validatePassword('longenough')).toBeTruthy();
    expect(validatePassword('Longenough1')).toBeNull();
  });

  it('validates registration', () => {
    expect(
      validateRegister({
        fullName: 'Ada',
        email: 'ada@example.com',
        password: 'Secret123',
        confirmPassword: 'Secret123',
      }),
    ).toBeNull();
    expect(
      validateRegister({
        fullName: 'Ada',
        email: 'ada@example.com',
        password: 'Secret123',
        confirmPassword: 'Secret124',
      }),
    ).toMatch(/match/i);
  });

  it('rejects blank task titles', () => {
    expect(validateTaskTitle('   ')).toBeTruthy();
    expect(validateTaskTitle('Ship feature')).toBeNull();
  });
});
