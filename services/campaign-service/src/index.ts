import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createLogger, requestLogger } from '@reachforge/logger';
import { config } from './config';
import healthRouter from './health';
import campaignRouter from './routes/campaigns';
import { connect, closeConnection } from './messaging/connection';
import { startResultConsumer } from './messaging/consumer';

const logger = createLogger(config.name, config.logLevel as any);
const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(requestLogger(logger));

app.use('/', healthRouter);
app.use('/api/v1/campaigns', campaignRouter);

app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Not found', timestamp: new Date().toISOString() });
});

const server = app.listen(config.port, () => {
  logger.info(`${config.name} started`, {
    port: config.port,
    env: config.nodeEnv,
    version: config.version,
    templateGrpc: `${config.templateGrpcHost}:${config.templateGrpcPort}`,
  });
});

connect()
  .then(() => startResultConsumer())
  .catch((err) => logger.error('Failed to connect to RabbitMQ', { err: err.message }));

function shutdown(signal: string): void {
  logger.info(`Received ${signal}, shutting down gracefully`);
  server.close(async () => {
    await closeConnection();
    logger.info(`${config.name} stopped`);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export default app;
