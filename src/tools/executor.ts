import { getTool } from './registry';
import type { ToolContext } from './types';

export type ToolExecutionResult = {
  ok: true;
  name: string;
  args: unknown;
  result: unknown;
  durationMs: number;
} | {
  ok: false;
  name: string;
  args: unknown;
  error: { message: string; details?: unknown };
  durationMs: number;
};

export const executeToolByName = async (name: string, args: unknown, ctx: ToolContext): Promise<ToolExecutionResult> => {
  const tool = getTool(name);
  const start = Date.now();
  if (!tool) {
    return { ok: false, name, args, error: { message: `Unknown tool: ${name}` }, durationMs: Date.now() - start };
  }
  try {
    if (tool.validateArgs) (tool.validateArgs as (a: unknown) => void)(args);
    const timeoutMs = tool.timeoutMs ?? 10_000;
    const result = await withTimeout(tool.execute(args, ctx), timeoutMs, ctx.signal);
    return { ok: true, name, args, result, durationMs: Date.now() - start };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Tool execution failed';
    const details = e instanceof Error ? { name: e.name, stack: e.stack } : e;
    return { ok: false, name, args, error: { message, details }, durationMs: Date.now() - start };
  }
};

const withTimeout = <T>(promise: Promise<T>, ms: number, signal?: AbortSignal): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error('Aborted'));
    };
    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }
    promise.then(
      (v) => { clearTimeout(timer); if (signal) signal.removeEventListener('abort', onAbort); resolve(v); },
      (err) => { clearTimeout(timer); if (signal) signal.removeEventListener('abort', onAbort); reject(err); }
    );
  });
};


