import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getCurrentSystemPrompt, getEnabledTools, buildToolingPrompt, computeToolsHash, clearPromptCache, isSystemPromptCustom } from '../systemPrompt';
import { registerTool, clearRegistry } from '../../tools/registry';
import { z } from 'zod';
import type { RootState } from '../../store';
import type { DevProfile } from '../../store/devSlice';
import type { RegisteredTool } from '../../tools/types';

// Mock the provider adapters
vi.mock('../../tools/providerAdapters/universal', () => {
  const mockGetOptimalPromptFormat = vi.fn((model: string) => {
    if (model.includes('claude')) return 'natural';
    if (model.includes('gpt')) return 'xml';
    return 'xml';
  });

  const mockBuildUniversalToolPrompt = vi.fn((format: string, tools: any[], options: any) => {
    if (tools.length === 0) return '';
    
    const { devProfile, includeAnnotations } = options || {};
    let prompt = `Format: ${format}\nTools: ${tools.map(t => t.name).join(', ')}`;
    
    if (includeAnnotations && devProfile) {
      prompt += '\nAnnotations: enabled';
    }
    
    if (options?.includeTokenCount) {
      prompt += '\n<!-- Token estimate: ~50 tokens -->';
    }
    
    return prompt;
  });

  return {
    getOptimalPromptFormat: mockGetOptimalPromptFormat,
    buildUniversalToolPrompt: mockBuildUniversalToolPrompt,
  };
});



describe('systemPrompt', () => {
  // Sample tools for testing
  const testTool1: RegisteredTool = {
    name: 'test_tool_1',
    description: 'A test tool',
    argsSchema: z.object({ input: z.string() }),
    sideEffects: false,
    execute: vi.fn(),
  };

  const testTool2: RegisteredTool = {
    name: 'test_tool_2', 
    description: 'Another test tool',
    argsSchema: z.object({ value: z.number() }),
    sideEffects: true,
    timeoutMs: 5000,
    execute: vi.fn(),
  };

  const createMockState = (overrides: Partial<RootState> = {}): RootState => ({
    chat: {
      selectedModel: 'gpt-4',
      currentConversationId: 'conv-1',
      messages: [],
      loading: false,
      error: null,
      activeAbortId: null,
    },
    dev: {
      profiles: {},
      globalDefaults: {
        enabledTools: {},
        permissions: {},
        defaults: {
          permission: 'allow' as const,
          timeoutMs: 10000,
          maxOutputKB: 100,
          maxParallel: 3,
          dryRun: false,
          exposeOpenAITools: false,
          useOllamaXmlPrompt: true,
        },
        modelParams: {
          temperature: 0.7,
          maxTokens: 2048,
          topP: 0.9,
          topK: 40,
          frequencyPenalty: 0,
          presencePenalty: 0,
          numCtx: 2048,
          repeatLastN: 64,
          repeatPenalty: 1.1,
          seed: 0,
          mirostat: 0,
          mirostatEta: 0.1,
          mirostatTau: 5.0,
          tfsZ: 1.0,
          minP: 0.0,
        },
        allowlist: { domains: [] },
        recentRuns: [],
      },
      askedPermissions: {},
    },
    models: { availableModels: [], loading: false },
    settings: { 
      settings: {
        chat: { temperature: 0.7, maxTokens: 2048, storeRawChunks: false },
        credentials: {},
      }
    },
    tools: {},
    aeons: { aeons: {} },
    ui: { sidebarWidth: 300 },
    ...overrides,
  });

  beforeEach(() => {
    clearRegistry();
    clearPromptCache();
    vi.clearAllMocks();
  });

  describe('getEnabledTools', () => {
    it('returns empty array when no conversation ID', () => {
      const state = createMockState();
      const result = getEnabledTools(state, null);
      expect(result).toEqual([]);
    });

    it('returns all tools when none are disabled', () => {
      registerTool(testTool1);
      registerTool(testTool2);
      
      const state = createMockState();
      const result = getEnabledTools(state, 'conv-1');
      
      expect(result).toHaveLength(2);
      expect(result.map(t => t.name)).toEqual(['test_tool_1', 'test_tool_2']);
    });

    it('filters out disabled tools', () => {
      registerTool(testTool1);
      registerTool(testTool2);
      
      const state = createMockState({
        dev: {
          ...createMockState().dev,
          profiles: {
            'conv-1': {
              ...createMockState().dev.globalDefaults,
              enabledTools: {
                'test_tool_1': false,
                'test_tool_2': true,
              },
            },
          },
        },
      });
      
      const result = getEnabledTools(state, 'conv-1');
      
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('test_tool_2');
    });

    it('filters out denied tools', () => {
      registerTool(testTool1);
      registerTool(testTool2);
      
      const state = createMockState({
        dev: {
          ...createMockState().dev,
          profiles: {
            'conv-1': {
              ...createMockState().dev.globalDefaults,
              permissions: {
                'test_tool_1': 'deny',
                'test_tool_2': 'ask',
              },
            },
          },
        },
      });
      
      const result = getEnabledTools(state, 'conv-1');
      
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('test_tool_2');
    });
  });

  describe('buildToolingPrompt', () => {
    it('returns empty string when no tools', () => {
      const devProfile = createMockState().dev.globalDefaults;
      const result = buildToolingPrompt('xml', [], devProfile);
      expect(result).toBe('');
    });

    it('builds prompt with tools', () => {
      const devProfile = createMockState().dev.globalDefaults;
      const result = buildToolingPrompt('xml', [testTool1], devProfile);
      
      expect(result).toContain('Format: xml');
      expect(result).toContain('Tools: test_tool_1');
    });

    it('includes annotations when requested', () => {
      const devProfile = createMockState().dev.globalDefaults;
      const result = buildToolingPrompt('xml', [testTool1], devProfile);
      
      expect(result).toContain('Annotations: enabled');
    });
  });

  describe('computeToolsHash', () => {
    it('generates consistent hash for same inputs', () => {
      const devProfile = createMockState().dev.globalDefaults;
      const hash1 = computeToolsHash([testTool1], devProfile);
      const hash2 = computeToolsHash([testTool1], devProfile);
      
      expect(hash1).toBe(hash2);
    });

    it('generates different hash for different tools', () => {
      const devProfile = createMockState().dev.globalDefaults;
      const hash1 = computeToolsHash([testTool1], devProfile);
      const hash2 = computeToolsHash([testTool2], devProfile);
      
      expect(hash1).not.toBe(hash2);
    });

    it('generates different hash for different dev profiles', () => {
      const devProfile1 = createMockState().dev.globalDefaults;
      const devProfile2 = {
        ...devProfile1,
        defaults: { ...devProfile1.defaults, timeoutMs: 5000 },
      };
      
      const hash1 = computeToolsHash([testTool1], devProfile1);
      const hash2 = computeToolsHash([testTool1], devProfile2);
      
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('getCurrentSystemPrompt', () => {
    it('returns empty string when no conversation ID', () => {
      const state = createMockState();
      const result = getCurrentSystemPrompt(state, null);
      expect(result).toBe('');
    });

    it('returns tools-only prompt when no custom prompt', () => {
      registerTool(testTool1);
      
      const state = createMockState();
      const result = getCurrentSystemPrompt(state, 'conv-1');
      
      expect(result).toContain('Format: xml');
      expect(result).toContain('Tools: test_tool_1');
    });

    it('appends tools to custom system prompt', () => {
      registerTool(testTool1);
      
      const state = createMockState({
        dev: {
          ...createMockState().dev,
          profiles: {
            'conv-1': {
              ...createMockState().dev.globalDefaults,
              customSystemPrompt: 'You are a helpful assistant.',
            },
          },
        },
      });
      
      const result = getCurrentSystemPrompt(state, 'conv-1');
      
      expect(result).toContain('You are a helpful assistant.');
      expect(result).toContain('Format: xml');
      expect(result).toContain('Tools: test_tool_1');
    });

    it('uses cache on subsequent calls with same hash', () => {
      registerTool(testTool1);
      
      const state = createMockState();
      const result1 = getCurrentSystemPrompt(state, 'conv-1');
      const result2 = getCurrentSystemPrompt(state, 'conv-1');
      
      expect(result1).toBe(result2);
      expect(result1).toContain('Format: xml');
      expect(result1).toContain('Tools: test_tool_1');
    });

    it('invalidates cache when model changes', () => {
      registerTool(testTool1);
      
      const state1 = createMockState();
      const result1 = getCurrentSystemPrompt(state1, 'conv-1');
      
      const state2 = createMockState({
        chat: { ...state1.chat, selectedModel: 'claude-3' },
      });
      const result2 = getCurrentSystemPrompt(state2, 'conv-1');
      
      // Should be different due to model change affecting format
      expect(result1).not.toBe(result2);
    });

    it('uses correct format for different models', () => {
      registerTool(testTool1);
      
      // Test Claude model
      const claudeState = createMockState({
        chat: { ...createMockState().chat, selectedModel: 'claude-3' },
      });
      const claudeResult = getCurrentSystemPrompt(claudeState, 'conv-1');
      expect(claudeResult).toContain('Format: natural');
      
      // Test GPT model  
      const gptState = createMockState({
        chat: { ...createMockState().chat, selectedModel: 'gpt-4' },
      });
      const gptResult = getCurrentSystemPrompt(gptState, 'conv-1');
      expect(gptResult).toContain('Format: xml');
    });
  });

  describe('isSystemPromptCustom', () => {
    it('returns false when no custom prompt', () => {
      const state = createMockState();
      const result = isSystemPromptCustom(state, 'conv-1');
      expect(result).toBe(false);
    });

    it('returns true when custom prompt exists', () => {
      const state = createMockState({
        dev: {
          ...createMockState().dev,
          profiles: {
            'conv-1': {
              ...createMockState().dev.globalDefaults,
              customSystemPrompt: 'Custom prompt',
            },
          },
        },
      });
      
      const result = isSystemPromptCustom(state, 'conv-1');
      expect(result).toBe(true);
    });

    it('returns false for null conversation ID', () => {
      const state = createMockState();
      const result = isSystemPromptCustom(state, null);
      expect(result).toBe(false);
    });
  });

  describe('clearPromptCache', () => {
    it('clears cache for specific conversation', () => {
      registerTool(testTool1);
      
      const state = createMockState();
      
      // Populate cache
      const result1 = getCurrentSystemPrompt(state, 'conv-1');
      const result2 = getCurrentSystemPrompt(state, 'conv-2');
      
      // Clear specific conversation
      clearPromptCache('conv-1');
      
      // Should rebuild for conv-1 but use cache for conv-2
      const result3 = getCurrentSystemPrompt(state, 'conv-1');
      const result4 = getCurrentSystemPrompt(state, 'conv-2');
      
      expect(result1).toBe(result3); // Same content
      expect(result2).toBe(result4); // Same cached result
    });

    it('clears all cache when no conversation specified', () => {
      registerTool(testTool1);
      
      const state = createMockState();
      
      // Populate cache
      const result1 = getCurrentSystemPrompt(state, 'conv-1');
      const result2 = getCurrentSystemPrompt(state, 'conv-2');
      
      // Clear all cache
      clearPromptCache();
      
      // Should rebuild for both conversations
      const result3 = getCurrentSystemPrompt(state, 'conv-1');
      const result4 = getCurrentSystemPrompt(state, 'conv-2');
      
      expect(result1).toBe(result3); // Same content
      expect(result2).toBe(result4); // Same content
    });
  });
});
