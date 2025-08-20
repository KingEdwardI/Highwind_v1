// Shared utilities and helpers for listeners

// Module-scoped controller map for true aborts
export const controllerMap = new Map<string, AbortController>();

// Conversation persistence helpers
export const CONVERSATIONS_STORAGE_KEY = 'highwind-conversations';

// Helper to safely convert unknown to Message[] by removing transient fields
export const sanitizeMessages = (messages: unknown[]): unknown[] => {
  return messages.map((m: unknown) => {
    const msg = m as Record<string, unknown>;
    const { raw, errorDetails, ...rest } = msg || {};
    return rest;
  });
};

// Convert unknown error into a structured, serializable object for UI
export const extractErrorDetails = (error: unknown): Record<string, unknown> => {
  const details: Record<string, unknown> = {};
  if (error instanceof Error) {
    details.name = error.name;
    details.message = error.message;
    if (error.stack) details.stack = error.stack;
  } else if (typeof error === 'string') {
    details.message = error;
  } else if (typeof error === 'object' && error !== null) {
    try {
      // Shallow spread may bring useful enumerable props
      Object.assign(details, error as Record<string, unknown>);
    } catch {}
  }
  // Axios-like fields if present
  const anyErr = error as Record<string, unknown>;
  if (anyErr) {
    if (anyErr.code && typeof anyErr.code === 'string') details.code = anyErr.code;
    if (anyErr.response && typeof anyErr.response === 'object') {
      const response = anyErr.response as Record<string, unknown>;
      details.response = {
        status: response.status,
        statusText: response.statusText,
        data: response.data,
        headers: response.headers,
      };
    }
    if (anyErr.request && typeof anyErr.request === 'object') {
      const request = anyErr.request as Record<string, unknown>;
      if (request.url) {
        details.request = { url: request.url };
      }
    }
  }
  return details;
};

// Lightweight sampler to query Tauri for system metrics snapshots
import { invoke } from '@tauri-apps/api/core';
import { INVOKE_GET_SYSTEM_METRICS } from '../../lib/config';

export type SystemMetrics = {
  timestamp_ms: number;
  cpu_usage_percent: number;
  mem_total_bytes: number;
  mem_used_bytes: number;
  net_total_received_bytes: number;
  net_total_transmitted_bytes: number;
};

export const getSystemMetricsSnapshot = async (): Promise<SystemMetrics | null> => {
  try {
    const res = await invoke(INVOKE_GET_SYSTEM_METRICS);
    return res as SystemMetrics;
  } catch (_e) {
    return null;
  }
};
