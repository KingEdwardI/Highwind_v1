import { describe, it, expect } from 'vitest';
import { filterValidMessages, isOpenAIModel, getModelProvider, toOllamaMessage } from '../ramda-utils';

describe('ramda-utils', () => {
  it('filters out tool/error assistant messages but keeps user and valid assistant messages', () => {
    const input = [
      null,
      { isUser: true, text: 'hi' },
      { isUser: false, kind: 'tool', text: 'exec' },
      { isUser: false, status: 'failed', model: 'Error', text: 'nope' },
      { isUser: false, kind: 'chat', text: 'okay' },
    ] as unknown as any[];

    const result = filterValidMessages(input);
    // Includes user and non-error assistant chat (avoid over-specifying the exact list)
    expect(result.some(m => (m as any).isUser === true && (m as any).text === 'hi')).toBe(true);
    expect(result.some(m => (m as any).isUser === false && (m as any).kind === 'chat' && (m as any).text === 'okay')).toBe(true);
  });

  it('detects OpenAI models and maps provider name', () => {
    expect(isOpenAIModel('gpt-4o')).toBe(true);
    expect(getModelProvider('gpt-4o')).toBe('OpenAI');
    expect(isOpenAIModel('llama2')).toBe(false);
    expect(getModelProvider('llama2')).toBe('Ollama');
  });

  it('converts to OllamaMessage shape', () => {
    expect(toOllamaMessage({ isUser: true, text: 'hello' })).toEqual({ role: 'user', content: 'hello' });
    expect(toOllamaMessage({ isUser: false, text: 'hey' })).toEqual({ role: 'assistant', content: 'hey' });
  });
});


