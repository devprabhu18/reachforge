import { getEnv, getEnvInt } from '@reachforge/shared-config';

export const config = {
  name: 'campaign-service',
  port: getEnvInt('CAMPAIGN_SERVICE_PORT', 3002),
  nodeEnv: getEnv('NODE_ENV', 'development'),
  logLevel: getEnv('LOG_LEVEL', 'info'),
  databaseUrl: getEnv('CAMPAIGN_DATABASE_URL', 'postgresql://campaign_user:campaign_pass@localhost:5433/campaign_db'),
  version: '0.1.0',
  templateGrpcHost: getEnv('TEMPLATE_SERVICE_HOST', 'localhost'),
  templateGrpcPort: getEnvInt('TEMPLATE_GRPC_PORT', 50051),
  // Prospect Service HTTP
  prospectServiceUrl: getEnv('PROSPECT_SERVICE_URL', 'http://localhost:3001'),
  prospectServiceTimeoutMs: getEnvInt('PROSPECT_SERVICE_TIMEOUT_MS', 5000),
  // Circuit breaker config
  cbTimeout: getEnvInt('CB_TIMEOUT_MS', 2000),
  cbErrorThresholdPercentage: getEnvInt('CB_ERROR_THRESHOLD_PERCENTAGE', 50),
  cbResetTimeout: getEnvInt('CB_RESET_TIMEOUT_MS', 10000),
  cbVolumeThreshold: getEnvInt('CB_VOLUME_THRESHOLD', 3),
  rabbitmqUrl: getEnv('RABBITMQ_URL', 'amqp://reachforge:reachforge_pass@localhost:5672/reachforge'),
} as const;

