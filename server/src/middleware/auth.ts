import type { NextFunction, Request, Response } from 'express';
import { getSupabaseAuthClient } from '../config/supabase.js';

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    email?: string;
    accessToken: string;
  };
}

/**
 * Express authentication middleware foundation.
 * Extracts the Bearer JWT from the Authorization header, verifies it against
 * Supabase Auth, and attaches the verified user identity to `req.auth`.
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Missing or malformed Authorization Bearer token.',
      },
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Empty authentication token.',
      },
    });
    return;
  }

  try {
    const supabase = getSupabaseAuthClient();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Authentication token is invalid or expired.',
        },
      });
      return;
    }

    req.auth = {
      userId: data.user.id,
      email: data.user.email,
      accessToken: token,
    };

    next();
  } catch (err) {
    next(err);
  }
}
