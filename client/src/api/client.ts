import { API_URL } from '../constants/config';
import { SessionTokens, Task, User } from '../types';
import { friendlyError } from '../utils/validation';

export class ApiClientError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string | null;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (err) {
    throw new ApiClientError(friendlyError(err), 0, 'NETWORK_ERROR');
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorBody = payload as {
      error?: { message?: string; code?: string };
    } | null;
    throw new ApiClientError(
      errorBody?.error?.message || 'Request failed',
      response.status,
      errorBody?.error?.code,
    );
  }

  const successBody = payload as { data: T };
  return successBody.data;
}

export const api = {
  register(input: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) {
    return request<{ user: User; session: SessionTokens }>('/api/auth/register', {
      method: 'POST',
      body: input,
    });
  },

  login(input: { emailOrUsername: string; password: string }) {
    return request<{ user: User; session: SessionTokens }>('/api/auth/login', {
      method: 'POST',
      body: input,
    });
  },

  logout(token: string) {
    return request<{ message: string }>('/api/auth/logout', {
      method: 'POST',
      token,
    });
  },

  me(token: string) {
    return request<{ user: User }>('/api/auth/me', { token });
  },

  listTasks(token: string) {
    return request<{ tasks: Task[] }>('/api/tasks', { token });
  },

  getTask(token: string, id: string) {
    return request<{ task: Task }>(`/api/tasks/${id}`, { token });
  },

  createTask(token: string, input: { title: string; notes?: string | null }) {
    return request<{ task: Task }>('/api/tasks', {
      method: 'POST',
      token,
      body: input,
    });
  },

  updateTask(
    token: string,
    id: string,
    input: { title?: string; notes?: string | null; completed?: boolean },
  ) {
    return request<{ task: Task }>(`/api/tasks/${id}`, {
      method: 'PUT',
      token,
      body: input,
    });
  },

  completeTask(token: string, id: string, completed: boolean) {
    return request<{ task: Task }>(`/api/tasks/${id}/complete`, {
      method: 'PATCH',
      token,
      body: { completed },
    });
  },

  deleteTask(token: string, id: string) {
    return request<{ message: string }>(`/api/tasks/${id}`, {
      method: 'DELETE',
      token,
    });
  },
};
