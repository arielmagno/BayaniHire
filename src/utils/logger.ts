/**
 * Production-grade logging utility
 * Replaces all console.log statements with structured logging.
 * warn/error are also forwarded to the monitoring service (P0-7) when a
 * Sentry DSN is configured — otherwise the forward is a no-op.
 */

import { captureError, captureMessage } from '../lib/monitoring';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

class Logger {
  private isDevelopment = import.meta.env.DEV;
  private enabledLevels: Set<LogLevel>;

  constructor() {
    this.enabledLevels = new Set(['error', 'warn']);
    if (this.isDevelopment) {
      this.enabledLevels.add('info');
      this.enabledLevels.add('debug');
    }
  }

  private log(level: LogLevel, message: string, context?: LogContext): void {
    if (!this.enabledLevels.has(level)) return;

    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...(context && { context }),
    };

    // In production, send to monitoring service (Sentry, DataDog, etc.)
    // For now, use console with proper formatting
    switch (level) {
      case 'debug':
        console.debug(`[${timestamp}] DEBUG:`, message, context || '');
        break;
      case 'info':
        console.info(`[${timestamp}] INFO:`, message, context || '');
        break;
      case 'warn':
        console.warn(`[${timestamp}] WARN:`, message, context || '');
        break;
      case 'error':
        console.error(`[${timestamp}] ERROR:`, message, context || '');
        break;
    }
  }

  debug(message: string, context?: LogContext): void {
    this.log('debug', message, context);
  }

  info(message: string, context?: LogContext): void {
    this.log('info', message, context);
  }

  warn(message: string, context?: LogContext): void {
    this.log('warn', message, context);
    captureMessage(message, 'warning', context);
  }

  error(message: string, error?: unknown, context?: LogContext): void {
    const errorContext = {
      ...context,
      ...(error instanceof Error && {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
      }),
    };
    this.log('error', message, errorContext);
    // Forward the real Error object so Sentry can group by stack trace.
    captureError(message, error, context);
  }
}

export const logger = new Logger();
