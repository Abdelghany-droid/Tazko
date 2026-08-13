import { Request, Response, NextFunction } from 'express';
import { getAnonClient, getAdminClient } from '../database/supabase';
import { AppError } from '../utils/errors';
import { AuthUser } from '../types';

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    const accessToken = header.slice(7).trim();
    if (!accessToken) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    }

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

    const user: AuthUser = {
      id: data.user.id,
      email: profile?.email || data.user.email || '',
      fullName:
        profile?.full_name ||
        (data.user.user_metadata?.full_name as string | undefined) ||
        '',
    };

    req.user = user;
    req.accessToken = accessToken;
    next();
  } catch (err) {
    next(err);
  }
}
