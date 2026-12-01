import { getEnv, getEnvInt } from '@reachforge/shared-config';

export const config = {
  name: 'prospect-service',
  port: getEnvInt('PROSPECT_SERVICE_PORT', 3001),
  nodeEnv: getEnv('NODE_ENV', 'development'),
  logLevel: getEnv('LOG_LEVEL', 'info'),
  databaseUrl: getEnv('PROSPECT_DATABASE_URL', 'postgresql://prospect_user:prospect_pass@localhost:5432/prospect_db'),
  version: '0.1.0',
} as const;
