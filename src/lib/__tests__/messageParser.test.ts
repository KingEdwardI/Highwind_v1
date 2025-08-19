import { describe, it, expect } from 'vitest';
import { parseMessageText, hasThinkBlocks } from '../messageParser';

describe('messageParser', () => {
  it('returns single text part when no think blocks', () => {
    const text = 'Hello world';
    expect(hasThinkBlocks(text)).toBe(false);
    expect(parseMessageText(text)).toEqual([
      { type: 'text', content: 'Hello world' },
    ]);
  });

  it('parses complete <think> blocks and surrounding text', () => {
    const text = 'Before<think>hidden thoughts</think>After';
    expect(hasThinkBlocks(text)).toBe(true);
    expect(parseMessageText(text)).toEqual([
      { type: 'text', content: 'Before' },
      { type: 'think', content: 'hidden thoughts', isIncomplete: false },
      { type: 'text', content: 'After' },
    ]);
  });

  it('marks unclosed think block as incomplete', () => {
    const text = 'Start<think>still thinking...';
    const parts = parseMessageText(text);
    expect(parts).toEqual([
      { type: 'text', content: 'Start' },
      { type: 'think', content: 'still thinking...', isIncomplete: true },
    ]);
  });
});


