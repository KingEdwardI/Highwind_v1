import type { RootState } from '../store';
import { buildUniversalToolPrompt, getOptimalPromptFormat } from '../tools/providerAdapters/universal';

/**
 * Get the current system prompt for a conversation
 * Priority: custom override > generated tooling prompt
 */
export const getCurrentSystemPrompt = (state: RootState, conversationId: string | null): string => {
  if (!conversationId) return '';
  
  const devProfile = state.dev.profiles[conversationId] || state.dev.globalDefaults;
  
  // Check for custom system prompt override first
  if (devProfile.customSystemPrompt) {
    return devProfile.customSystemPrompt;
  }
  
  // Generate tools system prompt based on current model
  const selectedModel = state.chat.selectedModel;
  const useXmlPrompt = devProfile.defaults.useOllamaXmlPrompt;
  
  // Only generate tool prompt if XML prompting is enabled
  if (useXmlPrompt) {
    return buildUniversalToolPrompt(getOptimalPromptFormat(selectedModel));
  }
  
  return '';
};

/**
 * Check if the current system prompt is custom (user-edited) or generated
 */
export const isSystemPromptCustom = (state: RootState, conversationId: string | null): boolean => {
  if (!conversationId) return false;
  
  const devProfile = state.dev.profiles[conversationId] || state.dev.globalDefaults;
  return Boolean(devProfile.customSystemPrompt);
};
