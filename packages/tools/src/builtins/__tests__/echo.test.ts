import { describe, it, expect } from 'vitest';
import { echoTool } from '../echo';

describe('echo tool', () => {
  describe('execute function', () => {
    it('echoes string arguments directly', async () => {
      const result = await echoTool.execute('Hello, world!');
      expect(result).toEqual({ echoed: 'Hello, world!' });
    });

    it('echoes text from object arguments', async () => {
      const result = await echoTool.execute({ text: 'Test message' });
      expect(result).toEqual({ echoed: 'Test message' });
    });

    it('handles empty strings', async () => {
      const result = await echoTool.execute('');
      expect(result).toEqual({ echoed: '' });
    });

    it('handles whitespace-only strings', async () => {
      const result = await echoTool.execute('   ');
      expect(result).toEqual({ echoed: '   ' });
    });

    it('handles special characters', async () => {
      const result = await echoTool.execute('!@#$%^&*()');
      expect(result).toEqual({ echoed: '!@#$%^&*()' });
    });

    it('handles unicode characters', async () => {
      const result = await echoTool.execute('Hello 世界');
      expect(result).toEqual({ echoed: 'Hello 世界' });
    });

    it('handles very long strings', async () => {
      const longText = 'a'.repeat(1000);
      const result = await echoTool.execute(longText);
      expect(result).toEqual({ echoed: longText });
    });
  });

  describe('tool definition', () => {
    it('has correct metadata', () => {
      expect(echoTool.name).toBe('echo');
      expect(echoTool.description).toBe('Development tool: echo text for testing and debugging purposes only.');
      expect(echoTool.title).toBe('Text: echo');
      expect(echoTool.category).toBe('text');
      expect(echoTool.keywords).toEqual(['echo']);
      expect(echoTool.aliases).toEqual(['say']);
      expect(echoTool.requiresArgs).toBe(true);
      expect(echoTool.conversationRole).toBe('terminal');
      expect(echoTool.autoContinue).toBe('never');
    });

    it('has execute function', () => {
      expect(typeof echoTool.execute).toBe('function');
    });

    it('has schemas', () => {
      expect(echoTool.argsSchema).toBeDefined();
      expect(echoTool.resultSchema).toBeDefined();
    });
  });

  describe('argument handling', () => {
    it('accepts string arguments', () => {
      const isValid = echoTool.argsSchema.safeParse('test string').success;
      expect(isValid).toBe(true);
    });

    it('accepts object with text property', () => {
      const isValid = echoTool.argsSchema.safeParse({ text: 'test' }).success;
      expect(isValid).toBe(true);
    });

    it('rejects invalid argument types', () => {
      const isValid = echoTool.argsSchema.safeParse(123).success;
      expect(isValid).toBe(false);
    });

    it('rejects object without text property', () => {
      const isValid = echoTool.argsSchema.safeParse({ message: 'test' }).success;
      expect(isValid).toBe(false);
    });
  });

  describe('result validation', () => {
    it('validates correct result structure', () => {
      const isValid = echoTool.resultSchema.safeParse({ echoed: 'test' }).success;
      expect(isValid).toBe(true);
    });

    it('rejects result without echoed property', () => {
      const isValid = echoTool.resultSchema.safeParse({ message: 'test' }).success;
      expect(isValid).toBe(false);
    });

    it('rejects result with non-string echoed value', () => {
      const isValid = echoTool.resultSchema.safeParse({ echoed: 123 }).success;
      expect(isValid).toBe(false);
    });
  });
});
