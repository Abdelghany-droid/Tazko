export interface User {
  id: string;
  email: string;
  fullName: string;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  expiresAt?: number;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiErrorBody {
  success: false;
  error: {
    message: string;
    code?: string;
  };
}

export type TaskFilter = 'all' | 'active' | 'completed';
