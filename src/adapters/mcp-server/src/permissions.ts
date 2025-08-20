import type { PermissionRequest, PermissionDecision } from './types';
import type { Logger } from './logger';

// Browser/Node.js compatibility layer
const isBrowser = typeof globalThis !== 'undefined' && 
                  'localStorage' in globalThis && 
                  (globalThis as any).localStorage !== null;

const storage = {
  getItem: (key: string): string | null => {
    if (isBrowser) {
      return (globalThis as any).localStorage.getItem(key);
    }
    // In Node.js environment, we'll use in-memory storage for now
    // TODO: Implement file-based storage for Node.js if needed
    return null;
  },
  
  setItem: (key: string, value: string): void => {
    if (isBrowser) {
      (globalThis as any).localStorage.setItem(key, value);
    }
    // In Node.js environment, we'll use in-memory storage for now
    // TODO: Implement file-based storage for Node.js if needed
  },
};

interface StoredPermission {
  toolName: string;
  scopes: string[];
  decision: 'allow' | 'deny';
  createdAt: string;
}

export class PermissionManager {
  private cache = new Map<string, PermissionDecision>();
  private storageKey: string;
  private logger: Logger;
  private onRequest?: (req: PermissionRequest) => Promise<PermissionDecision>;

  constructor(
    storageKey: string,
    logger: Logger,
    onRequest?: (req: PermissionRequest) => Promise<PermissionDecision>
  ) {
    this.storageKey = storageKey;
    this.logger = logger;
    this.onRequest = onRequest;
  }

  async init(): Promise<void> {
    try {
      const data = storage.getItem(this.storageKey);
      if (data) {
        const permissions: StoredPermission[] = JSON.parse(data);
        
        // Load into cache
        for (const perm of permissions) {
          const key = this.getCacheKey(perm.toolName, perm.scopes);
          this.cache.set(key, { allow: perm.decision === 'allow' });
        }
        
        this.logger.info(`Loaded ${permissions.length} permission decisions`);
      }
    } catch (error) {
      this.logger.warn('Failed to load permissions', { error });
    }
  }

  async check(req: PermissionRequest): Promise<PermissionDecision> {
    const key = this.getCacheKey(req.toolName, req.scopes);
    
    // Check cache first
    const cached = this.cache.get(key);
    if (cached) {
      this.logger.debug('Permission cache hit', { toolName: req.toolName, allow: cached.allow });
      return cached;
    }

    // If no callback provided, deny by default
    if (!this.onRequest) {
      this.logger.warn('No permission callback provided, denying by default', req);
      return { allow: false, reason: 'No permission handler configured' };
    }

    // Request decision
    this.logger.info('Requesting permission decision', req);
    const decision = await this.onRequest(req);
    
    // Store if requested
    if (decision.remember) {
      await this.store(req.toolName, req.scopes, decision.allow);
      this.cache.set(key, decision);
    }

    this.logger.info('Permission decision', { 
      toolName: req.toolName, 
      allow: decision.allow,
      remembered: decision.remember 
    });

    return decision;
  }

  private async store(toolName: string, scopes: string[], allow: boolean): Promise<void> {
    try {
      // Load existing permissions
      let permissions: StoredPermission[] = [];
      try {
        const data = storage.getItem(this.storageKey);
        if (data) {
          permissions = JSON.parse(data);
        }
      } catch (error) {
        // No existing data
      }

      // Add new permission
      permissions.push({
        toolName,
        scopes,
        decision: allow ? 'allow' : 'deny',
        createdAt: new Date().toISOString(),
      });

      // Save permissions
      storage.setItem(this.storageKey, JSON.stringify(permissions, null, 2));
    } catch (error) {
      this.logger.error('Failed to store permission decision', { error });
    }
  }

  private getCacheKey(toolName: string, scopes: string[]): string {
    return `${toolName}:${scopes.sort().join(',')}`;
  }
}
