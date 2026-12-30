import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { isSupabaseServerConfigured, serverEnv } from './config/env.js';
import { GraphDomainError } from './models/GraphErrors.js';

export function createApp(): Express {
  const app = express();

  app.use(
    cors({
      origin: serverEnv.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        service: 'depgraph-server',
        status: 'ok',
        supabaseConfigured: isSupabaseServerConfigured(),
      },
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof GraphDomainError) {
      res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });
      return;
    }

    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message,
      },
    });
  });

  return app;
}
