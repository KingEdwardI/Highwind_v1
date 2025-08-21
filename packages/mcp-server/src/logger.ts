export interface Logger {
  debug(message: string, meta?: unknown): void;
  info(message: string, meta?: unknown): void;
  warn(message: string, meta?: unknown): void;
  error(message: string, meta?: unknown): void;
}

export const createLogger = (
  onLog?: (level: string, message: string, meta?: unknown) => void
): Logger => {
  const log = (level: string, message: string, meta?: unknown) => {
    const timestamp = new Date().toISOString();
    
    // Always log to console in dev
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[${timestamp}] ${level.toUpperCase()}: ${message}`, meta || '');
    }
    
    // Forward to external logger if provided (for Observation Ward integration)
    const logMeta = typeof meta === 'object' && meta !== null ? { ...meta, timestamp } : { timestamp };
    onLog?.(level, message, logMeta);
  };

  return {
    debug: (msg, meta) => log('debug', msg, meta),
    info: (msg, meta) => log('info', msg, meta),
    warn: (msg, meta) => log('warn', msg, meta),
    error: (msg, meta) => log('error', msg, meta),
  };
};
