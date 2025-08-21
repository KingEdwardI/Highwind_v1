import { describe, it, expect, beforeEach } from 'vitest';
import { listDirTool } from '../listDir';

describe('listDirTool', () => {
  beforeEach(() => {
    // Mock window object for browser environment tests
    delete (globalThis as any).window;
  });

  it('should have correct tool metadata', () => {
    expect(listDirTool.name).toBe('porygon.fs.listDir');
    expect(listDirTool.description).toContain('List contents of a directory');
    expect(listDirTool.scopes).toEqual(['fs:read']);
    expect(listDirTool.sideEffects).toBe(false);
  });

  it('should validate args schema', () => {
    const validArgs = { path: '/some/path' };
    expect(() => listDirTool.argsSchema?.parse(validArgs)).not.toThrow();

    const invalidArgs = { notPath: 'value' };
    expect(() => listDirTool.argsSchema?.parse(invalidArgs)).toThrow();
  });

  it('should validate result schema', () => {
    const validResult = {
      entries: [
        { name: 'file.txt', isFile: true, isDirectory: false, isSymlink: false },
        { name: 'folder', isFile: false, isDirectory: true, isSymlink: false },
      ],
      count: 2,
    };
    expect(() => listDirTool.resultSchema?.parse(validResult)).not.toThrow();

    const invalidResult = { entries: 'not-an-array', count: 'not-a-number' };
    expect(() => listDirTool.resultSchema?.parse(invalidResult)).toThrow();
  });

  it('should throw error in browser environment', async () => {
    // Mock browser environment
    (globalThis as any).window = {};

    await expect(
      listDirTool.execute({ path: '/some/path' }, { signal: new AbortController().signal, now: () => new Date() })
    ).rejects.toThrow('File system access not available in browser environment');
  });
});
