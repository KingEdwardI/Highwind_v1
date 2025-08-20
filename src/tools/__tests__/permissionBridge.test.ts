import { describe, it, expect, vi, beforeEach } from 'vitest';

// Import the module fresh for each test to avoid state pollution
let permissionBridge: any;

describe('permissionBridge', () => {
  beforeEach(async () => {
    // Reset the handler between tests by re-importing the module
    vi.resetModules();
    permissionBridge = await import('../permissionBridge');
  });

  describe('setPermissionHandler', () => {
    it('sets the permission handler', async () => {
      const mockHandler = vi.fn().mockResolvedValue(true);
      
      permissionBridge.setPermissionHandler(mockHandler);
      
      const result = await permissionBridge.requestPermission('test-tool', 'Test description');
      expect(result).toBe(true);
      expect(mockHandler).toHaveBeenCalledWith('test-tool', 'Test description');
    });

    it('overwrites existing handler', async () => {
      const firstHandler = vi.fn().mockResolvedValue(false);
      const secondHandler = vi.fn().mockResolvedValue(true);
      
      permissionBridge.setPermissionHandler(firstHandler);
      permissionBridge.setPermissionHandler(secondHandler);
      
      const result = await permissionBridge.requestPermission('test-tool');
      expect(result).toBe(true);
      expect(firstHandler).not.toHaveBeenCalled();
      expect(secondHandler).toHaveBeenCalledWith('test-tool', undefined);
    });
  });

  describe('requestPermission', () => {
    it('returns false when no handler is set', async () => {
      const result = await permissionBridge.requestPermission('test-tool', 'Test description');
      expect(result).toBe(false);
    });

    it('calls handler with tool name and description', async () => {
      const mockHandler = vi.fn().mockResolvedValue(true);
      permissionBridge.setPermissionHandler(mockHandler);
      
      await permissionBridge.requestPermission('echo', 'Echo a message');
      
      expect(mockHandler).toHaveBeenCalledWith('echo', 'Echo a message');
    });

    it('calls handler with tool name only when no description provided', async () => {
      const mockHandler = vi.fn().mockResolvedValue(true);
      permissionBridge.setPermissionHandler(mockHandler);
      
      await permissionBridge.requestPermission('get_time');
      
      expect(mockHandler).toHaveBeenCalledWith('get_time', undefined);
    });

    it('returns handler result when handler is set', async () => {
      const mockHandler = vi.fn().mockResolvedValue(false);
      permissionBridge.setPermissionHandler(mockHandler);
      
      const result = await permissionBridge.requestPermission('test-tool');
      expect(result).toBe(false);
    });

    it('handles async handler that resolves to true', async () => {
      const mockHandler = vi.fn().mockResolvedValue(true);
      permissionBridge.setPermissionHandler(mockHandler);
      
      const result = await permissionBridge.requestPermission('test-tool');
      expect(result).toBe(true);
    });

    it('handles async handler that resolves to false', async () => {
      const mockHandler = vi.fn().mockResolvedValue(false);
      permissionBridge.setPermissionHandler(mockHandler);
      
      const result = await permissionBridge.requestPermission('test-tool');
      expect(result).toBe(false);
    });

    it('handles handler that throws error', async () => {
      const mockHandler = vi.fn().mockRejectedValue(new Error('Permission denied'));
      permissionBridge.setPermissionHandler(mockHandler);
      
      await expect(permissionBridge.requestPermission('test-tool')).rejects.toThrow('Permission denied');
    });
  });

  describe('integration', () => {
    it('works with real async handler', async () => {
      const realHandler = async (toolName: string, description?: string) => {
        // Simulate some async permission logic
        await new Promise(resolve => setTimeout(resolve, 10));
        return toolName === 'allowed-tool';
      };
      
      permissionBridge.setPermissionHandler(realHandler);
      
      const allowedResult = await permissionBridge.requestPermission('allowed-tool', 'This tool is allowed');
      const deniedResult = await permissionBridge.requestPermission('denied-tool', 'This tool is denied');
      
      expect(allowedResult).toBe(true);
      expect(deniedResult).toBe(false);
    });

    it('maintains handler state across multiple calls', async () => {
      let callCount = 0;
      const mockHandler = vi.fn().mockImplementation(async () => {
        callCount++;
        return callCount % 2 === 0; // Alternates between true/false
      });
      
      permissionBridge.setPermissionHandler(mockHandler);
      
      const result1 = await permissionBridge.requestPermission('test-tool');
      const result2 = await permissionBridge.requestPermission('test-tool');
      const result3 = await permissionBridge.requestPermission('test-tool');
      
      expect(result1).toBe(false); // callCount = 1
      expect(result2).toBe(true);  // callCount = 2
      expect(result3).toBe(false); // callCount = 3
      expect(mockHandler).toHaveBeenCalledTimes(3);
    });
  });
});
