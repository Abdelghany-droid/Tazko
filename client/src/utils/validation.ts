export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Za-z]/.test(password)) return 'Password must include a letter';
  if (!/[0-9]/.test(password)) return 'Password must include a number';
  return null;
}

export function validateLogin(emailOrUsername: string, password: string): string | null {
  if (!emailOrUsername.trim()) return 'Email or username is required';
  if (!password) return 'Password is required';
  return null;
}

export function validateRegister(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): string | null {
  if (!input.fullName.trim()) return 'Full name is required';
  if (!input.email.trim()) return 'Email is required';
  if (!isValidEmail(input.email)) return 'Enter a valid email address';
  const pwdError = validatePassword(input.password);
  if (pwdError) return pwdError;
  if (input.password !== input.confirmPassword) return 'Passwords do not match';
  return null;
}

export function validateTaskTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Title is required';
  if (trimmed.length > 200) return 'Title must be at most 200 characters';
  return null;
}

export function validateTaskNotes(notes: string): string | null {
  if (notes.length > 2000) return 'Notes must be at most 2000 characters';
  return null;
}

export function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function friendlyError(error: unknown, fallback = 'Something went wrong'): string {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  if (error instanceof Error) {
    if (error.message === 'Network request failed' || error.message.includes('Failed to fetch')) {
      return 'Network unavailable. Check your connection and try again.';
    }
    return error.message || fallback;
  }
  return fallback;
}
