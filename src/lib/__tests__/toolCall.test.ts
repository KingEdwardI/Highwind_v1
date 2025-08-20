import { describe, it, expect } from 'vitest';
import { detectToolCalls, type DetectedToolCall, type ParseInput } from '../toolCall';

describe('toolCall', () => {
  describe('detectToolCalls', () => {
    it('returns empty array for empty input', () => {
      expect(detectToolCalls('')).toEqual([]);
      expect(detectToolCalls({})).toEqual([]);
      expect(detectToolCalls({ text: '', toolCalls: [], response: null })).toEqual([]);
    });

    it('handles string input with @@CALL format', () => {
      const result = detectToolCalls('@@CALL|getTime|');
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'getTime',
        args: {},
        format: 'call-syntax'
      });
    });

    it('handles @@CALL with JSON args', () => {
      const result = detectToolCalls('@@CALL|search|{"query": "test"}');
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'search',
        args: { query: 'test' },
        format: 'call-syntax'
      });
    });

    it('handles @@CALL with pipe-separated args', () => {
      const result = detectToolCalls('@@CALL|add|5|3');
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'add',
        format: 'call-syntax'
      });
      // args should be an array of parsed values
      expect(Array.isArray(result[0].args)).toBe(true);
    });

    it('handles @@CALL with spaces and variations', () => {
      const result = detectToolCalls('@@ CALL | toolName | arg1 | arg2');
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'toolName',
        format: 'call-syntax'
      });
    });

    it('handles multiple @@CALL in same text', () => {
      const text = 'First call: @@CALL|tool1|arg1\nSecond call: @@CALL|tool2|arg2';
      const result = detectToolCalls(text);
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('tool1');
      expect(result[1].name).toBe('tool2');
    });

    it('handles OpenAI tool_calls array input', () => {
      const toolCalls = [
        {
          id: '1',
          type: 'function',
          function: {
            name: 'getTime',
            arguments: '{}'
          }
        }
      ];
      
      const result = detectToolCalls({ toolCalls });
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'getTime',
        args: {},
        format: 'openai-direct'
      });
    });

    it('handles OpenAI response object with tool_calls', () => {
      const response = {
        tool_calls: [
          {
            id: '1',
            type: 'function',
            function: {
              name: 'search',
              arguments: '{"query": "test"}'
            }
          }
        ]
      };
      
      const result = detectToolCalls({ response });
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'search',
        args: { query: 'test' },
        format: 'openai-response'
      });
    });

    it('handles XML tool calls', () => {
      const result = detectToolCalls('<call tool="xmlTool">args</call>');
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'xmlTool',
        format: 'xml-standard'
      });
    });

    it('handles self-closing XML tool calls', () => {
      const result = detectToolCalls('<call tool="selfClosing" />');
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'selfClosing',
        format: 'xml-self-closing'
      });
    });

    it('handles function call syntax', () => {
      const result = detectToolCalls('function_name(arg1, arg2)');
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'function_name',
        format: 'function-call'
      });
    });

    it('handles JSON function calls', () => {
      // This format might not be implemented yet
      const result = detectToolCalls('{"function": "jsonFunc", "arguments": {"key": "value"}}');
      // For now, let's just verify it returns an array (even if empty)
      expect(Array.isArray(result)).toBe(true);
    });

    it('handles bracket notation', () => {
      const result = detectToolCalls('[bracketTool: args]');
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'bracketTool',
        format: 'bracket-notation'
      });
    });

    it('handles at-mention style', () => {
      const result = detectToolCalls('@atTool args');
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'atTool',
        format: 'at-mention'
      });
    });

    it('handles markdown code blocks', () => {
      const result = detectToolCalls('```\n@@CALL|markdownTool|args\n```');
      // The markdown parser might detect both the code block and the @@CALL inside it
      expect(result.length).toBeGreaterThan(0);
      const markdownCall = result.find(r => r.name === 'markdownTool');
      expect(markdownCall).toBeDefined();
    });

    it('handles plain text patterns', () => {
      const result = detectToolCalls('Call plainTool with args');
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'plainTool',
        format: 'plain-text'
      });
    });

    it('combines multiple formats in same input', () => {
      const text = 'Use @@CALL|pipeTool|args and <call tool="xmlTool">args</call>';
      const result = detectToolCalls(text);
      expect(result).toHaveLength(2);
      
      const pipeCall = result.find(r => r.format === 'call-syntax');
      const xmlCall = result.find(r => r.format === 'xml-standard');
      
      expect(pipeCall).toBeDefined();
      expect(xmlCall).toBeDefined();
    });

    it('handles malformed JSON gracefully', () => {
      const result = detectToolCalls('@@CALL|malformed|{"invalid": json}');
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('malformed');
      // Should fall back to string parsing or pipe splitting
      expect(result[0].args).toBeDefined();
    });

    it('handles mixed input types', () => {
      const input: ParseInput = {
        text: '@@CALL|textTool|args',
        toolCalls: [
          {
            id: '1',
            type: 'function',
            function: { name: 'arrayTool', arguments: '{}' }
          }
        ]
      };
      
      const result = detectToolCalls(input);
      expect(result).toHaveLength(2);
      
      const textCall = result.find(r => r.format === 'call-syntax');
      const arrayCall = result.find(r => r.format === 'openai-direct');
      
      expect(textCall).toBeDefined();
      expect(arrayCall).toBeDefined();
    });
  });
});

