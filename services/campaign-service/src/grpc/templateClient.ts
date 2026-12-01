import path from 'path';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import CircuitBreaker from 'opossum';
import { createLogger } from '@reachforge/logger';
import { config } from '../config';
import type { TemplateServiceClient, RenderTemplateRequest, RenderTemplateResponse } from '../types/proto/template/v1/TemplateService';

const logger = createLogger(config.name, config.logLevel as 'debug' | 'info' | 'warn' | 'error');

const PROTO_PATH = path.resolve(
  __dirname,
  '../../../../contracts/proto/template/v1/template.proto',
);

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const proto = grpc.loadPackageDefinition(packageDefinition) as any;

function createClient(): TemplateServiceClient {
  const address = `${config.templateGrpcHost}:${config.templateGrpcPort}`;
  return new proto.template.v1.TemplateService(
    address,
    grpc.credentials.createInsecure(),
  ) as TemplateServiceClient;
}

// Raw gRPC call wrapped in a Promise — this is what the circuit breaker protects.
function callRenderTemplate(req: RenderTemplateRequest): Promise<RenderTemplateResponse> {
  return new Promise((resolve, reject) => {
    const client = createClient();
    const deadline = new Date(Date.now() + config.cbTimeout);

    client.renderTemplate(req, { deadline }, (err, response) => {
      grpc.closeClient(client);
      if (err) {
        reject(err);
      } else {
        resolve(response!);
      }
    });
  });
}

// ── Circuit Breaker ───────────────────────────────────────────────────────────
//
// Configuration (all values from env, documented here):
//   timeout               2000 ms  — max time to wait for a gRPC response
//   errorThresholdPercentage  50 % — open breaker when ≥50% of requests fail
//   volumeThreshold            3   — minimum requests before stats are evaluated
//   resetTimeout          10000 ms — wait before moving from OPEN → HALF_OPEN
//
// States:
//   CLOSED    — normal; all calls go through
//   OPEN      — breaker tripped; fallback fires immediately (no gRPC call made)
//   HALF_OPEN — one test call allowed; success → CLOSED, failure → OPEN again

const breaker = new CircuitBreaker(callRenderTemplate, {
  timeout: config.cbTimeout,
  errorThresholdPercentage: config.cbErrorThresholdPercentage,
  volumeThreshold: config.cbVolumeThreshold,
  resetTimeout: config.cbResetTimeout,
});

breaker.on('open', () =>
  logger.warn('Circuit breaker OPEN — Template Service unreachable, using fallback', {
    resetTimeoutMs: config.cbResetTimeout,
  }),
);
breaker.on('halfOpen', () =>
  logger.info('Circuit breaker HALF_OPEN — sending test request to Template Service'),
);
breaker.on('close', () =>
  logger.info('Circuit breaker CLOSED — Template Service recovered, normal operation resumed'),
);
breaker.on('fallback', (result) =>
  logger.warn('Circuit breaker fallback activated', { result }),
);
breaker.on('reject', () =>
  logger.warn('Circuit breaker OPEN — request rejected without calling Template Service'),
);
breaker.on('timeout', () =>
  logger.warn('Circuit breaker: gRPC call timed out', { timeoutMs: config.cbTimeout }),
);
breaker.on('failure', (err: Error) =>
  logger.error('Circuit breaker: gRPC call failed', { error: err.message }),
);
breaker.on('success', () =>
  logger.debug('Circuit breaker: gRPC call succeeded'),
);

// Fallback: return a stub so the caller can still proceed.
breaker.fallback(() => ({
  templateId: 'unavailable',
  subject: '[Template Service unavailable]',
  body: '[Could not render template — Template Service is currently unreachable. Please try again later.]',
}));

export async function renderTemplate(req: RenderTemplateRequest): Promise<RenderTemplateResponse & { fallback?: boolean }> {
  const result = await breaker.fire(req) as RenderTemplateResponse;
  const isFallback = result.templateId === 'unavailable';
  return { ...result, fallback: isFallback };
}

export function getBreakerState(): string {
  return breaker.opened ? 'OPEN' : breaker.halfOpen ? 'HALF_OPEN' : 'CLOSED';
}

export function getBreakerStats() {
  const stats = breaker.stats;
  return {
    state: getBreakerState(),
    fires: stats.fires,
    successes: stats.successes,
    failures: stats.failures,
    fallbacks: stats.fallbacks,
    rejects: stats.rejects,
    timeouts: stats.timeouts,
  };
}
