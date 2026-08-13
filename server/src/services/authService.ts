import { getAdminClient, getAnonClient } from '../database/supabase';
import { AppError } from '../utils/errors';
import { AuthResponse, AuthUser } from '../types';
import { LoginInput, RegisterInput } from '../utils/validation';

function toAuthResponse(
  userId: string,
  email: string,
  fullName: string,
  session: {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    expires_at?: number;
  },
): AuthResponse {
  return {
    user: { id: userId, email, fullName },
    session: {
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
      expiresIn: session.expires_in,
      expiresAt: session.expires_at,
    },
  };
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const admin = getAdminClient();
  const email = input.email.toLowerCase();

  const { data: existing } = await admin
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existing) {
    throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.fullName },
  });

  if (error || !data.user) {
    const msg = error?.message?.toLowerCase() || '';
    if (msg.includes('already') || msg.includes('registered')) {
      throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
    }
    throw new AppError(400, 'Unable to create account. Please try again.', 'REGISTER_FAILED');
  }

  await admin.from('profiles').upsert({
    id: data.user.id,
    full_name: input.fullName,
    email,
  });

  const anon = getAnonClient();
  const { data: signInData, error: signInError } = await anon.auth.signInWithPassword({
    email,
    password: input.password,
  });

  if (signInError || !signInData.session) {
    throw new AppError(
      500,
      'Account created but automatic sign-in failed. Please log in.',
      'REGISTER_LOGIN_FAILED',
    );
  }

  return toAuthResponse(data.user.id, email, input.fullName, signInData.session);
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const identifier = input.emailOrUsername.trim().toLowerCase();
  const anon = getAnonClient();
  const admin = getAdminClient();

  let email = identifier;

  if (!identifier.includes('@')) {
    const { data: profile } = await admin
      .from('profiles')
      .select('email')
      .ilike('email', `${identifier}@%`)
      .limit(1)
      .maybeSingle();

    if (!profile?.email) {
      throw new AppError(401, 'Invalid email/username or password', 'INVALID_CREDENTIALS');
    }
    email = profile.email;
  }

  const { data, error } = await anon.auth.signInWithPassword({
    email,
    password: input.password,
  });

  if (error || !data.session || !data.user) {
    throw new AppError(401, 'Invalid email/username or password', 'INVALID_CREDENTIALS');
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('full_name, email')
    .eq('id', data.user.id)
    .maybeSingle();

  return toAuthResponse(
    data.user.id,
    profile?.email || data.user.email || email,
    profile?.full_name || (data.user.user_metadata?.full_name as string) || '',
    data.session,
  );
}

export async function logout(accessToken: string): Promise<void> {
  try {
    await getAdminClient().auth.admin.signOut(accessToken);
  } catch {
    // Best-effort: client will clear local session regardless
  }
}

export async function getSessionUser(accessToken: string): Promise<AuthUser> {
  const anon = getAnonClient();
  const { data, error } = await anon.auth.getUser(accessToken);

  if (error || !data.user) {
    throw new AppError(401, 'Invalid or expired session', 'UNAUTHORIZED');
  }

  const admin = getAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('full_name, email')
    .eq('id', data.user.id)
    .maybeSingle();

  return {
    id: data.user.id,
    email: profile?.email || data.user.email || '',
    fullName:
      profile?.full_name ||
      (data.user.user_metadata?.full_name as string | undefined) ||
      '',
  };
}
