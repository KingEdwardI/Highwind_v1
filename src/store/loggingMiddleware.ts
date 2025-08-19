import { Middleware } from '@reduxjs/toolkit';
import { createConsola } from 'consola';

// Create a dedicated logger for Redux actions
const reduxLogger = createConsola({
  level: 4, // Info level - can be configured
  formatOptions: {
    colors: true,
    compact: false,
    date: true,
  }
});

// Helper to truncate long strings
const truncate = (str: string, length: number = 50): string => {
  if (typeof str !== 'string') return String(str);
  if (str.length <= length) return str;
  return str.substring(0, length - 3) + '...';
};

// Helper to extract meaningful info from payload without action type coupling
const extractPayloadSummary = (payload: unknown): Record<string, unknown> | null => {
  if (!payload || typeof payload !== 'object') {
    return payload ? { value: payload } : null;
  }
  
  const data = payload as Record<string, unknown>;
  const keys = Object.keys(data);
  
  if (keys.length === 0) return null;
  
  // Extract the most relevant fields for logging
  const summary: Record<string, unknown> = {};
  
  // Common meaningful fields
  const relevantFields = ['id', 'text', 'message', 'status', 'type', 'error', 'loading'];
  
  for (const field of relevantFields) {
    if (field in data) {
      const value = data[field];
      summary[field] = typeof value === 'string' ? truncate(value, 30) : value;
    }
  }
  
  // If no relevant fields found, include first few keys
  if (Object.keys(summary).length === 0) {
    const firstKeys = keys.slice(0, 3);
    for (const key of firstKeys) {
      const value = data[key];
      summary[key] = typeof value === 'string' ? truncate(value, 20) : value;
    }
  }
  
  return Object.keys(summary).length > 0 ? summary : null;
};

// Configuration for logging behavior
interface LoggingConfig {
  skipActions?: string[];
  logPayload?: boolean;
  logDuration?: boolean;
  durationThreshold?: number; // ms
}

const defaultConfig: LoggingConfig = {
  skipActions: [
    'chat/setIsTyping',
    'ui/setMousePosition', 
    'ui/updateScrollPosition',
  ],
  logPayload: true,
  logDuration: true,
  durationThreshold: 1, // Log duration if > 1ms
};

export const createLoggingMiddleware = (config: LoggingConfig = {}): Middleware => {
  const mergedConfig = { ...defaultConfig, ...config };
  
  return (_store) => (next) => (action: unknown) => {
    const typedAction = action as { type: string; payload?: unknown };
    
    // Skip noisy actions
    if (mergedConfig.skipActions?.includes(typedAction.type)) {
      return next(action);
    }
    
    const startTime = performance.now();
    
    // Execute the action
    const result = next(action);
    
    const endTime = performance.now();
    const duration = endTime - startTime;
    
    // Build log data
    const logData: Record<string, unknown> = {
      action: typedAction.type,
    };
    
    // Add payload if enabled and present
    if (mergedConfig.logPayload) {
      const payloadSummary = extractPayloadSummary(typedAction.payload);
      if (payloadSummary) {
        logData.payload = payloadSummary;
      }
    }
    
    // Add duration if noteworthy
    if (mergedConfig.logDuration && duration > (mergedConfig.durationThreshold || 1)) {
      logData.duration = `${duration.toFixed(1)}ms`;
    }
    
    // Log with appropriate level based on action type
    if (typedAction.type.includes('error') || typedAction.type.includes('fail')) {
      reduxLogger.error(logData);
    } else if (typedAction.type.includes('warn')) {
      reduxLogger.warn(logData);
    } else {
      reduxLogger.info(logData);
    }
    
    return result;
  };
};

// Default middleware export for convenience
export const loggingMiddleware = createLoggingMiddleware();



// Enhanced error logging middleware using consola
export const errorLoggingMiddleware: Middleware = (_store) => (next) => (action: unknown) => {
  const typedAction = action as { type: string; payload?: unknown };
  
  try {
    return next(action);
  } catch (error) {
    // Log comprehensive error information
    reduxLogger.error('Redux middleware error', {
      action: typedAction.type,
      payload: typedAction.payload,
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error,
      timestamp: new Date().toISOString()
    });
    
    throw error;
  }
};
