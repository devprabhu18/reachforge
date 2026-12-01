import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createLogger, requestLogger } from '@reachforge/logger';
import { config } from './config';
import healthRouter from './health';
import templateRouter from './routes/templates';
import { startGrpcServer } from './grpc/server';

const logger = createLogger(config.name, config.logLevel as any);
const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(requestLogger(logger));

app.use('/', healthRouter);
app.use('/api/v1/templates', templateRouter);

app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Not found', timestamp: new Date().toISOString() });
});

const httpServer = app.listen(config.port, () => {
  logger.info(`${config.name} HTTP started`, { port: config.port, env: config.nodeEnv, version: config.version });
});

startGrpcServer(config.grpcPort).then((grpcServer) => {
  function shutdown(signal: string): void {
    logger.info(`Received ${signal}, shutting down gracefully`);
    grpcServer.tryShutdown(() => {
      logger.info('gRPC server stopped');
    });
    httpServer.close(() => {
      logger.info(`${config.name} HTTP stopped`);
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000);
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}).catch((err) => {
  logger.error('Failed to start gRPC server', { error: err instanceof Error ? err.message : err });
  process.exit(1);
});

export default app;
