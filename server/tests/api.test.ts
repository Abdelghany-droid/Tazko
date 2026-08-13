import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

vi.mock('../src/config/env', () => ({
  env: {
    PORT: 3001,
    SUPABASE_URL: 'http://localhost:54321',
    SUPABASE_ANON_KEY: 'test-anon',
    SUPABASE_SERVICE_ROLE_KEY: 'test-service',
    JWT_SECRET: 'test-jwt-secret-min-16',
    CORS_ORIGIN: '*',
    RATE_LIMIT_WINDOW_MS: 60_000,
    RATE_LIMIT_MAX: 1000,
    AUTH_RATE_LIMIT_MAX: 1000,
    NODE_ENV: 'test',
  },
}));

const mockGetUser = vi.fn();
const mockSignIn = vi.fn();
const mockCreateUser = vi.fn();
const mockSignOut = vi.fn();
const mockFrom = vi.fn();

vi.mock('../src/database/supabase', () => ({
  getAnonClient: () => ({
    auth: {
      getUser: mockGetUser,
      signInWithPassword: mockSignIn,
    },
  }),
  getAdminClient: () => ({
    auth: {
      admin: {
        createUser: mockCreateUser,
        signOut: mockSignOut,
      },
    },
    from: mockFrom,
  }),
  createUserScopedClient: () => ({
    from: mockFrom,
  }),
}));

import { createApp } from '../src/app';

function chain(result: { data: unknown; error: unknown; count?: number }) {
  const api: Record<string, unknown> = {};
  const self = () => api;
  api.select = self;
  api.insert = self;
  api.update = self;
  api.delete = self;
  api.upsert = self;
  api.eq = self;
  api.ilike = self;
  api.limit = self;
  api.order = () => Promise.resolve(result);
  api.maybeSingle = async () => result;
  api.single = async () => result;
  api.then = (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
    Promise.resolve(result).then(resolve, reject);
  return api;
}

describe('API security & auth', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('blocks unauthenticated task access', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid login', async () => {
    mockFrom.mockReturnValue(chain({ data: null, error: null }));
    mockSignIn.mockResolvedValue({ data: { session: null, user: null }, error: { message: 'bad' } });

    const res = await request(app).post('/api/auth/login').send({
      emailOrUsername: 'user@example.com',
      password: 'WrongPass1',
    });

    expect(res.status).toBe(401);
  });

  it('registers and returns session', async () => {
    mockFrom.mockReturnValue(chain({ data: null, error: null }));
    mockCreateUser.mockResolvedValue({
      data: { user: { id: 'u1', email: 'new@example.com' } },
      error: null,
    });
    mockSignIn.mockResolvedValue({
      data: {
        user: { id: 'u1', email: 'new@example.com', user_metadata: { full_name: 'New User' } },
        session: {
          access_token: 'access',
          refresh_token: 'refresh',
          expires_in: 3600,
        },
      },
      error: null,
    });

    const res = await request(app).post('/api/auth/register').send({
      fullName: 'New User',
      email: 'new@example.com',
      password: 'Secret123',
      confirmPassword: 'Secret123',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.session.accessToken).toBe('access');
    expect(res.body.data.user.email).toBe('new@example.com');
  });

  it('allows authenticated task list only for token user', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'user-a', email: 'a@example.com', user_metadata: { full_name: 'A' } } },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return chain({ data: { full_name: 'A', email: 'a@example.com' }, error: null });
      }
      return chain({
        data: [
          {
            id: 't1',
            user_id: 'user-a',
            title: 'Mine',
            notes: null,
            completed: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
        error: null,
      });
    });

    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', 'Bearer valid-token');

    expect(res.status).toBe(200);
    expect(res.body.data.tasks).toHaveLength(1);
    expect(res.body.data.tasks[0].user_id).toBe('user-a');
  });

  it('logout requires auth', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(401);
  });
});
