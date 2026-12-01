import { Router } from 'express';
import type { HealthResponse, ReadinessResponse } from '@reachforge/shared-types';
import { PrismaClient } from './generated/prisma';
import { config } from './config';

const prisma = new PrismaClient();
const router = Router();
const startTime = Date.now();

router.get('/health', (_req, res) => {
  const response: HealthResponse = {
    status: 'healthy',
    service: config.name,
    version: config.version,
    uptime: Math.floor((Date.now() - startTime) / 1000),
    timestamp: new Date().toISOString(),
  };
  res.status(200).json(response);
});

router.get('/ready', async (_req, res) => {
  let dbStatus: 'pass' | 'fail' = 'fail';
  let dbMessage: string | undefined;

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'pass';
  } catch (err) {
    dbMessage = err instanceof Error ? err.message : 'Database unreachable';
  }

  const ready = dbStatus === 'pass';
  const response: ReadinessResponse = {
    ready,
    service: config.name,
    checks: [{ name: 'database', status: dbStatus, message: dbMessage }],
    timestamp: new Date().toISOString(),
  };

  res.status(ready ? 200 : 503).json(response);
});

export default router;
