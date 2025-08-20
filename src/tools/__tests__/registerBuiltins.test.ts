import { describe, it, expect, vi, beforeEach } from 'vitest';
import { registerBuiltinTools } from '../registerBuiltins';
import * as registry from '../registry';

// Mock the registry module
vi.mock('../registry', () => ({
  registerTools: vi.fn(),
}));

describe('registerBuiltins', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers all builtin tools', () => {
    registerBuiltinTools();

    expect(registry.registerTools).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ name: 'get_time' }),
        expect.objectContaining({ name: 'add' }),
        expect.objectContaining({ name: 'echo' }),
      ])
    );
  });

  it('registers exactly 3 tools', () => {
    registerBuiltinTools();

    const callArgs = (registry.registerTools as any).mock.calls[0][0];
    expect(callArgs).toHaveLength(3);
  });

  it('registers tools with correct structure', () => {
    registerBuiltinTools();

    const callArgs = (registry.registerTools as any).mock.calls[0][0];
    callArgs.forEach((tool: any) => {
      expect(tool).toHaveProperty('name');
      expect(tool).toHaveProperty('description');
      expect(tool).toHaveProperty('execute');
      expect(typeof tool.execute).toBe('function');
    });
  });
});
