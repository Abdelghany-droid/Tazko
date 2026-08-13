import { ApiClientError } from '../src/api/client';
import { APP_NAME } from '../src/constants/config';

describe('security & config', () => {
  it('uses configurable app name placeholder by default', () => {
    expect(APP_NAME).toContain('APP_NAME');
  });

  it('ApiClientError does not expose stack secrets by default message', () => {
    const err = new ApiClientError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    expect(err.message).toBe('Invalid credentials');
    expect(err.status).toBe(401);
    expect(JSON.stringify(err)).not.toMatch(/service.role|SUPABASE_SERVICE/i);
  });
});
