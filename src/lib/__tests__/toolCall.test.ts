import { describe, it, expect } from 'vitest';
import { detectToolCalls } from '../toolCall';

describe('detectToolCalls - @@CALL syntax', () => {
  describe('basic functionality', () => {
    it('should parse simple tool calls without arguments', () => {
      const calls = detectToolCalls('@@CALL|get_time|');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        name: 'get_time',
        args: {},
        format: 'call-syntax'
      });
    });

    it('should parse tool calls with JSON arguments', () => {
      const calls = detectToolCalls('@@CALL|add|{"a":2,"b":3}');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        name: 'add',
        args: { a: 2, b: 3 },
        format: 'call-syntax'
      });
    });

    it('should parse tool calls with simple string arguments', () => {
      const calls = detectToolCalls('@@CALL|echo|Hello world');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        name: 'echo',
        args: 'Hello world',
        format: 'call-syntax'
      });
    });

    it('should parse tool calls with multiple pipe-separated arguments', () => {
      const calls = detectToolCalls('@@CALL|multi_arg|arg1|arg2|arg3');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        name: 'multi_arg',
        args: ['arg1', 'arg2', 'arg3'],
        format: 'call-syntax'
      });
    });
  });

  describe('spacing tolerance', () => {
    it('should handle spaces around CALL keyword', () => {
      const calls = detectToolCalls('@@ CALL |get_time|');
      expect(calls).toHaveLength(1);
      expect(calls[0].name).toBe('get_time');
    });

    it('should handle spaces around pipes', () => {
      const calls = detectToolCalls('@@CALL | get_time | {"locale": "en-US"} ');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        name: 'get_time',
        args: { locale: 'en-US' }
      });
    });

    it('should handle inconsistent spacing', () => {
      const calls = detectToolCalls('@@ CALL| echo |Hello world  ');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        name: 'echo',
        args: 'Hello world'
      });
    });
  });

  describe('edge cases', () => {
    it('should handle missing final pipe', () => {
      const calls = detectToolCalls('@@CALL|get_time');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        name: 'get_time',
        args: {}
      });
    });

    it('should handle empty arguments with double pipe', () => {
      const calls = detectToolCalls('@@CALL|get_time||');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        name: 'get_time',
        args: {}
      });
    });

    it('should handle tool names with numbers and underscores', () => {
      const calls = detectToolCalls('@@CALL|tool_name_123|');
      expect(calls).toHaveLength(1);
      expect(calls[0].name).toBe('tool_name_123');
    });

    it('should handle complex nested JSON', () => {
      const calls = detectToolCalls('@@CALL|complex|{"nested":{"key":"value"},"array":[1,2,3]}');
      expect(calls).toHaveLength(1);
      expect(calls[0].args).toEqual({
        nested: { key: 'value' },
        array: [1, 2, 3]
      });
    });
  });

  describe('multiple calls', () => {
    it('should parse multiple calls on the same line', () => {
      const calls = detectToolCalls('@@CALL|echo|first @@CALL|echo|second');
      expect(calls).toHaveLength(2);
      expect(calls[0]).toMatchObject({ name: 'echo', args: 'first' });
      expect(calls[1]).toMatchObject({ name: 'echo', args: 'second' });
    });

    it('should parse calls separated by text', () => {
      const calls = detectToolCalls('First @@CALL|echo|hi then some text @@CALL|echo|bye');
      expect(calls).toHaveLength(2);
      expect(calls[0].args).toBe('hi then some text');
      expect(calls[1].args).toBe('bye');
    });

    it('should parse calls on different lines', () => {
      const text = `Here is the time:
@@CALL|get_time|
And here is a sum:
@@CALL|add|{"a":1,"b":2}`;
      const calls = detectToolCalls(text);
      expect(calls).toHaveLength(2);
      expect(calls[0].name).toBe('get_time');
      expect(calls[1].name).toBe('add');
    });
  });

  describe('invalid syntax', () => {
    it('should not match without @@ prefix', () => {
      const calls = detectToolCalls('CALL|get_time|');
      expect(calls).toHaveLength(0);
    });

    it('should not match with space between @ symbols', () => {
      const calls = detectToolCalls('@ @CALL|get_time|');
      expect(calls).toHaveLength(0);
    });

    it('should not match without CALL keyword', () => {
      const calls = detectToolCalls('@@|get_time|');
      expect(calls).toHaveLength(0);
    });

    it('should not match with invalid tool names', () => {
      const calls = detectToolCalls('@@CALL|123invalid|');
      expect(calls).toHaveLength(0);
    });

    it('should not match tool names starting with numbers', () => {
      const calls = detectToolCalls('@@CALL|9tool|');
      expect(calls).toHaveLength(0);
    });
  });

  describe('argument parsing', () => {
    it('should parse JSON arrays as arguments', () => {
      const calls = detectToolCalls('@@CALL|process|[1,2,3]');
      expect(calls[0].args).toEqual([1, 2, 3]);
    });

    it('should parse quoted strings', () => {
      const calls = detectToolCalls('@@CALL|echo|"Hello, world!"');
      expect(calls[0].args).toBe('"Hello, world!"');
    });

    it('should handle pipes in JSON arguments', () => {
      const calls = detectToolCalls('@@CALL|echo|{"text":"hello|world"}');
      expect(calls[0].args).toEqual({ text: 'hello|world' });
    });

    it('should parse numbers as arguments', () => {
      const calls = detectToolCalls('@@CALL|process|42');
      expect(calls[0].args).toBe('42');
    });

    it('should handle malformed JSON gracefully', () => {
      const calls = detectToolCalls('@@CALL|echo|{broken json');
      expect(calls[0].args).toBe('{broken json');
    });
  });

  describe('context preservation', () => {
    it('should preserve raw match in output', () => {
      const calls = detectToolCalls('@@CALL|get_time|');
      expect(calls[0].raw).toBe('@@CALL|get_time|');
    });

    it('should handle calls embedded in sentences', () => {
      const text = 'Let me check the time @@CALL|get_time| for you.';
      const calls = detectToolCalls(text);
      expect(calls).toHaveLength(1);
      expect(calls[0].name).toBe('get_time');
    });
  });

  describe('backwards compatibility', () => {
    it('should still parse XML format', () => {
      const calls = detectToolCalls('<call tool="get_time">{}</call>');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        name: 'get_time',
        args: {},
        format: 'xml-standard'
      });
    });

    it('should parse both formats in the same text', () => {
      const calls = detectToolCalls('@@CALL|echo|new format <call tool="echo">old format</call>');
      expect(calls).toHaveLength(2);
      expect(calls[0].format).toBe('call-syntax');
      expect(calls[1].format).toBe('xml-standard');
    });
  });
});
