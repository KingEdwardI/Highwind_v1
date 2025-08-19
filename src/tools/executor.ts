import { getTool } from './registry';
import type { ToolContext } from './types';
import type { RootState } from '../store';
import type { DevProfile } from '../store/devSlice';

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

export const executeToolByName = async (
  name: string, 
  args: unknown, 
  ctx: ToolContext,
  conversationId: string,
  getState: () => RootState,
  onPermissionRequest?: (toolName: string) => Promise<boolean>
): Promise<ToolExecutionResult> => {
  const tool = getTool(name);
  const start = Date.now();
  
  if (!tool) {
    return { ok: false, name, args, error: { message: `Unknown tool: ${name}` }, durationMs: Date.now() - start };
  }

  try {
    const state = getState();
    const devProfile = getDevProfile(state, conversationId);
    
    // Check if tool is enabled
    const isEnabled = devProfile.enabledTools[name] ?? true; // default enabled
    if (!isEnabled) {
      throw new Error(`Tool "${name}" is disabled in dev settings`);
    }
    
    // Check permissions
    const permission = devProfile.permissions[name] ?? devProfile.defaults.permission;
    if (permission === "deny") {
      throw new Error(`Tool "${name}" is denied by dev settings`);
    }
    
    if (permission === "ask") {
      const hasAsked = state.dev.askedPermissions[conversationId]?.[name];
      if (!hasAsked && onPermissionRequest) {
        const granted = await onPermissionRequest(name);
        if (!granted) {
          throw new Error(`Permission denied for tool "${name}"`);
        }
      } else if (!hasAsked) {
        throw new Error(`Tool "${name}" requires permission (ask mode)`);
      }
    }
    
    // Allowlist check for network-related tools
    if (isNetworkTool(name, args)) {
      checkAllowlist(args, devProfile.allowlist.domains);
    }
    
    // Validation / parsing via Zod schema (preferred) or legacy validateArgs
    let parsedArgs: unknown = args;
    if (tool.argsSchema) {
      parsedArgs = (tool.argsSchema as { parse: (v: unknown) => unknown }).parse(args);
    } else if (tool.validateArgs) {
      (tool.validateArgs as (a: unknown) => void)(args);
    }
    
    // Apply dev guards
    const timeoutMs = Math.min(tool.timeoutMs ?? 10_000, devProfile.defaults.timeoutMs);
    
    // Dry run mode
    if (devProfile.defaults.dryRun) {
      return { 
        ok: true, 
        name, 
        args, 
        result: { message: `DRY RUN: Would execute ${name}`, args }, 
        durationMs: Date.now() - start 
      };
    }
    
    // Execute tool
    const result = await withTimeout(tool.execute(parsedArgs as never, ctx), timeoutMs, ctx.signal);
    const truncatedResult = truncateOutput(result, devProfile.defaults.maxOutputKB);
    
    return { ok: true, name, args, result: truncatedResult, durationMs: Date.now() - start };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Tool execution failed';
    const details = e instanceof Error ? { name: e.name, stack: e.stack } : e;
    return { ok: false, name, args, error: { message, details }, durationMs: Date.now() - start };
  }
};

// Helper function to get dev profile for a conversation
const getDevProfile = (state: RootState, conversationId: string): DevProfile => {
  return state.dev.profiles[conversationId] || state.dev.globalDefaults;
};

// Helper function to check if a tool is network-related
const isNetworkTool = (name: string, args: unknown): boolean => {
  // Check for common network tool patterns
  if (name.includes('fetch') || name.includes('http') || name.includes('request')) {
    return true;
  }
  
  // Check if args contain URL-like patterns
  if (args && typeof args === 'object') {
    const argsStr = JSON.stringify(args).toLowerCase();
    return argsStr.includes('http://') || argsStr.includes('https://') || argsStr.includes('url');
  }
  
  return false;
};

// Helper function to check allowlist
const checkAllowlist = (args: unknown, allowedDomains: string[]): void => {
  if (allowedDomains.length === 0) {
    throw new Error('Network requests blocked: no domains in allowlist');
  }
  
  // Extract URLs from args
  const urls = extractUrls(args);
  
  for (const url of urls) {
    try {
      const hostname = new URL(url).hostname;
      const isAllowed = allowedDomains.some(domain => 
        hostname === domain || hostname.endsWith(`.${domain}`)
      );
      
      if (!isAllowed) {
        throw new Error(`Blocked by allowlist: ${hostname}`);
      }
    } catch (e) {
      if (e instanceof Error && e.message.includes('Blocked by allowlist')) {
        throw e;
      }
      // If URL parsing fails, be permissive for now
    }
  }
};

// Helper function to extract URLs from args
const extractUrls = (args: unknown): string[] => {
  const urls: string[] = [];
  const urlPattern = /https?:\/\/[^\s<>]+/gi;
  
  if (typeof args === 'string') {
    const matches = args.match(urlPattern);
    if (matches) urls.push(...matches);
  } else if (args && typeof args === 'object') {
    const argsStr = JSON.stringify(args);
    const matches = argsStr.match(urlPattern);
    if (matches) urls.push(...matches);
  }
  
  return urls;
};

// Helper function to truncate output
const truncateOutput = (result: unknown, maxKB: number): unknown => {
  const maxBytes = maxKB * 1024;
  const resultStr = JSON.stringify(result);
  
  if (new Blob([resultStr]).size <= maxBytes) {
    return result;
  }
  
  // Truncate and add warning
  const truncated = resultStr.slice(0, Math.floor(maxBytes * 0.9));
  return {
    truncated: true,
    originalSize: new Blob([resultStr]).size,
    maxSize: maxBytes,
    data: JSON.parse(truncated + '"}'), // Try to close JSON properly
  };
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


