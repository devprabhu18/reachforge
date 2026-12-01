import { getEnv, getEnvInt } from '@reachforge/shared-config';

export const config = {
  name: 'template-service',
  port: getEnvInt('TEMPLATE_SERVICE_PORT', 3003),
  grpcPort: getEnvInt('TEMPLATE_GRPC_PORT', 50051),
  nodeEnv: getEnv('NODE_ENV', 'development'),
  logLevel: getEnv('LOG_LEVEL', 'info'),
  databaseUrl: getEnv('TEMPLATE_DATABASE_URL', 'postgresql://template_user:template_pass@localhost:5434/template_db'),
  version: '0.1.0',
} as const;
