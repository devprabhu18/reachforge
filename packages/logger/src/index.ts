import type { Request, Response, NextFunction } from 'express';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  service: string;
  message: string;
  requestId?: string;
  [key: string]: unknown;
}

export class Logger {
  private serviceName: string;
  private minLevel: LogLevel;

  constructor(serviceName: string, minLevel: LogLevel = 'info') {
    this.serviceName = serviceName;
    this.minLevel = minLevel;
  }

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] >= LOG_LEVELS[this.minLevel];
  }

  private write(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      service: this.serviceName,
      message,
      ...meta,
    };

    const output = JSON.stringify(entry);
    if (level === 'error') {
      process.stderr.write(output + '\n');
    } else {
      process.stdout.write(output + '\n');
    }
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.write('debug', message, meta);
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.write('info', message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.write('warn', message, meta);
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.write('error', message, meta);
  }

  child(meta: Record<string, unknown>): ChildLogger {
    return new ChildLogger(this, meta);
  }
}

export class ChildLogger {
  constructor(private parent: Logger, private meta: Record<string, unknown>) {}

  debug(message: string, extra?: Record<string, unknown>): void {
    this.parent.debug(message, { ...this.meta, ...extra });
  }
  info(message: string, extra?: Record<string, unknown>): void {
    this.parent.info(message, { ...this.meta, ...extra });
  }
  warn(message: string, extra?: Record<string, unknown>): void {
    this.parent.warn(message, { ...this.meta, ...extra });
  }
  error(message: string, extra?: Record<string, unknown>): void {
    this.parent.error(message, { ...this.meta, ...extra });
  }
}

export function createLogger(serviceName: string, level?: LogLevel): Logger {
  const logLevel = (level ?? (process.env['LOG_LEVEL'] as LogLevel)) ?? 'info';
  return new Logger(serviceName, logLevel);
}

// Express request logging middleware
export function requestLogger(logger: Logger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const start = Date.now();
    const requestId =
      (req.headers['x-request-id'] as string) ??
      Math.random().toString(36).substring(2, 11);

    res.setHeader('x-request-id', requestId);

    res.on('finish', () => {
      const duration = Date.now() - start;
      logger.info('HTTP request', {
        requestId,
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs: duration,
        userAgent: req.headers['user-agent'],
      });
    });

    next();
  };
}
