import { getEnv, getEnvInt } from '@reachforge/shared-config';

export const config = {
  name: 'outreach-service',
  port: getEnvInt('OUTREACH_SERVICE_PORT', 3004),
  nodeEnv: getEnv('NODE_ENV', 'development'),
  logLevel: getEnv('LOG_LEVEL', 'info'),
  databaseUrl: getEnv('OUTREACH_DATABASE_URL', 'postgresql://outreach_user:outreach_pass@localhost:5435/outreach_db'),
  version: '0.1.0',
} as const;
