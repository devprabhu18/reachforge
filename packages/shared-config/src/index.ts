// Shared configuration utilities for all services

export interface ServiceConfig {
  name: string;
  port: number;
  nodeEnv: string;
  logLevel: string;
  databaseUrl: string;
  version: string;
}

export function getEnv(key: string, fallback?: string): string {
  const value = process.env[key];
  if (value !== undefined) return value;
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing required environment variable: ${key}`);
}

export function getEnvInt(key: string, fallback?: number): number {
  const raw = process.env[key];
  if (raw !== undefined) {
    const parsed = parseInt(raw, 10);
    if (!isNaN(parsed)) return parsed;
  }
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing or invalid integer environment variable: ${key}`);
}

export function loadServiceConfig(
  serviceName: string,
  portKey: string,
  dbUrlKey: string,
): ServiceConfig {
  return {
    name: serviceName,
    port: getEnvInt(portKey, 3000),
    nodeEnv: getEnv('NODE_ENV', 'development'),
    logLevel: getEnv('LOG_LEVEL', 'info'),
    databaseUrl: getEnv(dbUrlKey),
    version: getEnv('npm_package_version', '0.1.0'),
  };
}
