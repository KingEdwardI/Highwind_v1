import { describe, it, expect } from 'vitest';
import { addTool } from '../add';

describe('add tool', () => {
  describe('coerceNumbers function', () => {
    it('handles object with a and b properties', async () => {
      const result = await addTool.execute({ a: 5, b: 3 });
      expect(result).toEqual({ sum: 8 });
    });

    it('handles array of numbers', async () => {
      const result = await addTool.execute([1, 2, 3, 4]);
      expect(result).toEqual({ sum: 10 });
    });

    it('handles object with numbers array', async () => {
      const result = await addTool.execute({ numbers: [10, 20, 30] });
      expect(result).toEqual({ sum: 60 });
    });

    it('handles object with input string', async () => {
      const result = await addTool.execute({ input: '5 10 15' });
      expect(result).toEqual({ sum: 30 });
    });

    it('handles single number', async () => {
      const result = await addTool.execute(42);
      expect(result).toEqual({ sum: 42 });
    });

    it('handles string with numbers', async () => {
      const result = await addTool.execute('1,2,3');
      expect(result).toEqual({ sum: 6 });
    });

    it('handles string with spaces and commas', async () => {
      const result = await addTool.execute('1 2, 3 4');
      expect(result).toEqual({ sum: 10 });
    });

    it('filters out non-numeric values', async () => {
      const result = await addTool.execute(['1', 'abc', '2', 'def', '3']);
      expect(result).toEqual({ sum: 6 });
    });

    it('handles decimal numbers', async () => {
      const result = await addTool.execute({ a: 1.5, b: 2.5 });
      expect(result).toEqual({ sum: 4 });
    });

    it('handles negative numbers', async () => {
      const result = await addTool.execute({ a: -5, b: 10 });
      expect(result).toEqual({ sum: 5 });
    });

    it('throws error for empty input', async () => {
      await expect(addTool.execute([])).rejects.toThrow('Provide two numbers, e.g. {"a":2,"b":3} or "/add 2 3"');
    });

    it('throws error for invalid input', async () => {
      await expect(addTool.execute('abc def')).rejects.toThrow('Provide two numbers, e.g. {"a":2,"b":3} or "/add 2 3"');
    });

    it('handles mixed valid and invalid input', async () => {
      const result = await addTool.execute(['1', 'invalid', '2', 'also-invalid', '3']);
      expect(result).toEqual({ sum: 6 });
    });
  });

  describe('tool definition', () => {
    it('has correct metadata', () => {
      expect(addTool.name).toBe('add');
      expect(addTool.description).toBe('Return the sum of numbers.');
      expect(addTool.title).toBe('Math: add');
      expect(addTool.category).toBe('text');
      expect(addTool.keywords).toContain('sum');
      expect(addTool.keywords).toContain('math');
      expect(addTool.aliases).toContain('sum');
      expect(addTool.aliases).toContain('plus');
      expect(addTool.requiresArgs).toBe(true);
      expect(addTool.conversationRole).toBe('terminal');
      expect(addTool.autoContinue).toBe('never');
    });

    it('has execute function', () => {
      expect(typeof addTool.execute).toBe('function');
    });

    it('has schemas', () => {
      expect(addTool.argsSchema).toBeDefined();
      expect(addTool.resultSchema).toBeDefined();
    });
  });

  describe('edge cases', () => {
    it('handles very large numbers', async () => {
      const result = await addTool.execute({ a: 1e15, b: 2e15 });
      expect(result.sum).toBe(3e15);
    });

    it('handles zero values', async () => {
      const result = await addTool.execute({ a: 0, b: 0 });
      expect(result).toEqual({ sum: 0 });
    });

    it('handles single zero', async () => {
      const result = await addTool.execute(0);
      expect(result).toEqual({ sum: 0 });
    });

    it('throws error for empty object', async () => {
      await expect(addTool.execute({})).rejects.toThrow('Provide two numbers, e.g. {"a":2,"b":3} or "/add 2 3"');
    });

    it('throws error for null input', async () => {
      await expect(addTool.execute(null as any)).rejects.toThrow('Provide two numbers, e.g. {"a":2,"b":3} or "/add 2 3"');
    });

    it('throws error for undefined input', async () => {
      await expect(addTool.execute(undefined as any)).rejects.toThrow('Provide two numbers, e.g. {"a":2,"b":3} or "/add 2 3"');
    });
  });
});
