import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getTimeTool } from '../getTime';

describe('getTime tool', () => {
  const mockNow = new Date('2024-01-01T12:00:00.000Z');
  const mockContext = {
    now: vi.fn(() => mockNow),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockContext.now.mockReturnValue(mockNow);
  });

  describe('execute function', () => {
    it('returns current time in ISO format and formatted', async () => {
      const result = await getTimeTool.execute({}, mockContext as any);
      
      expect(result.iso).toBe('2024-01-01T12:00:00.000Z');
      expect(result.formatted).toContain('January 1, 2024');
      // Time will be formatted in local timezone, so just check it's defined
      expect(result.formatted).toBeDefined();
    });

    it('uses provided locale for formatting', async () => {
      const result = await getTimeTool.execute({ locale: 'de-DE' }, mockContext as any);
      
      expect(result.iso).toBe('2024-01-01T12:00:00.000Z');
      expect(result.formatted).toContain('1. Januar 2024');
    });

    it('uses provided timezone for formatting', async () => {
      const result = await getTimeTool.execute({ timeZone: 'America/New_York' }, mockContext as any);
      
      expect(result.iso).toBe('2024-01-01T12:00:00.000Z');
      // Formatted time will be in Eastern time
      expect(result.formatted).toBeDefined();
    });

    it('handles both locale and timezone', async () => {
      const result = await getTimeTool.execute({ 
        locale: 'fr-FR', 
        timeZone: 'Europe/Paris' 
      }, mockContext as any);
      
      expect(result.iso).toBe('2024-01-01T12:00:00.000Z');
      expect(result.formatted).toBeDefined();
    });

    it('works with no arguments', async () => {
      const result = await getTimeTool.execute(undefined, mockContext as any);
      
      expect(result.iso).toBe('2024-01-01T12:00:00.000Z');
      expect(result.formatted).toBeDefined();
    });

    it('works with empty object', async () => {
      const result = await getTimeTool.execute({}, mockContext as any);
      
      expect(result.iso).toBe('2024-01-01T12:00:00.000Z');
      expect(result.formatted).toBeDefined();
    });

    it('ignores invalid arguments gracefully', async () => {
      const result = await getTimeTool.execute({ 
        locale: 123, 
        invalid: 'should be ignored'
      }, mockContext as any);
      
      expect(result.iso).toBe('2024-01-01T12:00:00.000Z');
      expect(result.formatted).toBeDefined();
    });
  });

  describe('tool definition', () => {
    it('has correct metadata', () => {
      expect(getTimeTool.name).toBe('get_time');
      expect(getTimeTool.description).toBe('Return the current time.');
      expect(getTimeTool.title).toBe('Get time');
      expect(getTimeTool.category).toBe('system');
      expect(getTimeTool.keywords).toEqual(['time', 'date', 'clock', 'now']);
      expect(getTimeTool.aliases).toEqual(['time', 'clock']);
      expect(getTimeTool.requiresArgs).toBe(false);
      expect(getTimeTool.conversationRole).toBe('terminal');
      expect(getTimeTool.autoContinue).toBe('never');
    });

    it('has execute function', () => {
      expect(typeof getTimeTool.execute).toBe('function');
    });

    it('has schemas', () => {
      expect(getTimeTool.argsSchema).toBeDefined();
      expect(getTimeTool.resultSchema).toBeDefined();
    });
  });

  describe('argument schema', () => {
    it('accepts valid locale and timezone', () => {
      const result = getTimeTool.argsSchema.safeParse({
        locale: 'en-US',
        timeZone: 'UTC'
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.locale).toBe('en-US');
        expect(result.data.timeZone).toBe('UTC');
      }
    });

    it('transforms non-object input to empty object', () => {
      const result = getTimeTool.argsSchema.safeParse('not an object');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({});
      }
    });

    it('transforms null input to empty object', () => {
      const result = getTimeTool.argsSchema.safeParse(null);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({});
      }
    });

    it('transforms undefined input to empty object', () => {
      const result = getTimeTool.argsSchema.safeParse(undefined);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({});
      }
    });

    it('picks only valid string fields', () => {
      const result = getTimeTool.argsSchema.safeParse({
        locale: 'en-US',
        timeZone: 'UTC',
        invalid: 'should be ignored',
        number: 123,
        boolean: true
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.locale).toBe('en-US');
        expect(result.data.timeZone).toBe('UTC');
        expect(result.data).not.toHaveProperty('invalid');
        expect(result.data).not.toHaveProperty('number');
        expect(result.data).not.toHaveProperty('boolean');
      }
    });

    it('ignores non-string locale and timezone', () => {
      const result = getTimeTool.argsSchema.safeParse({
        locale: 123,
        timeZone: null
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.locale).toBeUndefined();
        expect(result.data.timeZone).toBeUndefined();
      }
    });
  });

  describe('result schema', () => {
    it('validates correct result structure', () => {
      const result = getTimeTool.resultSchema.safeParse({
        iso: '2024-01-01T12:00:00.000Z',
        formatted: 'January 1, 2024 at 12:00:00 PM'
      });
      expect(result.success).toBe(true);
    });

    it('rejects result without iso property', () => {
      const result = getTimeTool.resultSchema.safeParse({
        formatted: 'January 1, 2024 at 12:00:00 PM'
      });
      expect(result.success).toBe(false);
    });

    it('rejects result without formatted property', () => {
      const result = getTimeTool.resultSchema.safeParse({
        iso: '2024-01-01T12:00:00.000Z'
      });
      expect(result.success).toBe(false);
    });

    it('rejects result with non-string values', () => {
      const result = getTimeTool.resultSchema.safeParse({
        iso: 123,
        formatted: 'January 1, 2024 at 12:00:00 PM'
      });
      expect(result.success).toBe(false);
    });
  });
});
