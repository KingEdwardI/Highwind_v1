import { describe, it, expect } from 'vitest';
import { parseMessageText, hasThinkBlocks, type ParsedMessagePart } from '../messageParser';

describe('messageParser', () => {
  describe('parseMessageText', () => {
    it('returns empty array for empty/null input', () => {
      expect(parseMessageText('')).toEqual([]);
      expect(parseMessageText(null as any)).toEqual([]);
      expect(parseMessageText(undefined as any)).toEqual([]);
    });

    it('returns single text part for plain text without think blocks', () => {
      const result = parseMessageText('Hello world');
      expect(result).toEqual([
        { type: 'text', content: 'Hello world' }
      ]);
    });

    it('parses complete think blocks correctly', () => {
      const result = parseMessageText('Before <think>inner thought</think> after');
      expect(result).toEqual([
        { type: 'text', content: 'Before ' },
        { type: 'think', content: 'inner thought', isIncomplete: false },
        { type: 'text', content: ' after' }
      ]);
    });

    it('handles multiple complete think blocks', () => {
      const result = parseMessageText('<think>first</think>middle<think>second</think>');
      expect(result).toEqual([
        { type: 'think', content: 'first', isIncomplete: false },
        { type: 'text', content: 'middle' },
        { type: 'think', content: 'second', isIncomplete: false }
      ]);
    });

    it('handles unclosed think block at end', () => {
      const result = parseMessageText('Before <think>unclosed thought');
      expect(result).toEqual([
        { type: 'text', content: 'Before ' },
        { type: 'think', content: 'unclosed thought', isIncomplete: true }
      ]);
    });

    it('handles unclosed think block with text after', () => {
      const result = parseMessageText('<think>started but not finished');
      expect(result).toEqual([
        { type: 'think', content: 'started but not finished', isIncomplete: true }
      ]);
    });

    it('trims whitespace around think block content', () => {
      const result = parseMessageText('<think>  content with spaces  </think>');
      expect(result).toEqual([
        { type: 'think', content: 'content with spaces', isIncomplete: false }
      ]);
    });

    it('handles nested think blocks (treats as text)', () => {
      const result = parseMessageText('<think>outer <think>inner</think>');
      expect(result).toEqual([
        { type: 'think', content: 'outer <think>inner', isIncomplete: false }
      ]);
    });

    it('handles think blocks with newlines', () => {
      const result = parseMessageText('<think>line1\nline2</think>');
      expect(result).toEqual([
        { type: 'think', content: 'line1\nline2', isIncomplete: false }
      ]);
    });

    it('handles empty think blocks', () => {
      const result = parseMessageText('<think></think>');
      expect(result).toEqual([
        { type: 'think', content: '', isIncomplete: false }
      ]);
    });

    it('handles whitespace-only think blocks', () => {
      const result = parseMessageText('<think>   </think>');
      expect(result).toEqual([
        { type: 'think', content: '', isIncomplete: false }
      ]);
    });

    it('handles text with only whitespace between think blocks', () => {
      const result = parseMessageText('<think>first</think>   <think>second</think>');
      expect(result).toEqual([
        { type: 'think', content: 'first', isIncomplete: false },
        { type: 'think', content: 'second', isIncomplete: false }
      ]);
    });
  });

  describe('hasThinkBlocks', () => {
    it('returns false for text without think blocks', () => {
      expect(hasThinkBlocks('')).toBe(false);
      expect(hasThinkBlocks('plain text')).toBe(false);
      expect(hasThinkBlocks('text with <other>tags</other>')).toBe(false);
    });

    it('returns true for text with complete think blocks', () => {
      expect(hasThinkBlocks('<think>content</think>')).toBe(true);
      expect(hasThinkBlocks('before <think>content</think> after')).toBe(true);
    });

    it('returns true for text with unclosed think blocks', () => {
      expect(hasThinkBlocks('<think>unclosed')).toBe(true);
      expect(hasThinkBlocks('before <think>unclosed')).toBe(true);
    });

    it('handles multiple think blocks', () => {
      expect(hasThinkBlocks('<think>first</think><think>second</think>')).toBe(true);
    });
  });
});


