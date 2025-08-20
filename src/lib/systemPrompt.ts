import type { RootState } from '../store';

/**
 * Get the current system prompt for a conversation
 * Priority: custom override > (temporarily no generated tooling prompt)
 */
export const getCurrentSystemPrompt = (state: RootState, conversationId: string | null): string => {
  if (!conversationId) return '';
  
  const devProfile = state.dev.profiles[conversationId] || state.dev.globalDefaults;
  
  // Check for custom system prompt override first
  if (devProfile.customSystemPrompt) {
    return devProfile.customSystemPrompt;
  }
  
  // Temporarily disable tools-generated system prompt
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
