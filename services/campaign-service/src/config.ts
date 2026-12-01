import { getEnv, getEnvInt } from '@reachforge/shared-config';

export const config = {
  name: 'campaign-service',
  port: getEnvInt('CAMPAIGN_SERVICE_PORT', 3002),
  nodeEnv: getEnv('NODE_ENV', 'development'),
  logLevel: getEnv('LOG_LEVEL', 'info'),
  databaseUrl: getEnv('CAMPAIGN_DATABASE_URL', 'postgresql://campaign_user:campaign_pass@localhost:5433/campaign_db'),
  version: '0.1.0',
} as const;
