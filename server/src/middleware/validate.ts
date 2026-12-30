import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { ValidationError } from '../models/ApiErrors.js';

export function validateBody<T extends ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      next(
        new ValidationError(
          parsed.error.issues[0]?.message ?? 'Invalid request body.',
          parsed.error.flatten()
        )
      );
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function validateParams<T extends ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      next(
        new ValidationError(
          parsed.error.issues[0]?.message ?? 'Invalid route parameters.',
          parsed.error.flatten()
        )
      );
      return;
    }
    req.params = parsed.data;
    next();
  };
}
