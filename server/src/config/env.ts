import dotenv from 'dotenv';

dotenv.config();

export interface ServerEnv {
  port: number;
  nodeEnv: 'development' | 'test' | 'production';
  corsOrigin: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey: string;
}

function parseNodeEnv(value: string | undefined): ServerEnv['nodeEnv'] {
  if (value === 'production' || value === 'test') {
    return value;
  }
  return 'development';
}

export const serverEnv: ServerEnv = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: parseNodeEnv(process.env.NODE_ENV),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  supabaseUrl: process.env.SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY ?? '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
};

export function isSupabaseServerConfigured(): boolean {
  return Boolean(
    serverEnv.supabaseUrl &&
      (serverEnv.supabaseAnonKey || serverEnv.supabaseServiceRoleKey)
  );
}
