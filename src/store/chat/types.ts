// Chat-related TypeScript interfaces and types
import type { DetectedToolCall } from '../../lib/toolCall';

export interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: string; // Store as ISO string
  status?: 'sending' | 'sent' | 'failed';
  kind?: 'chat' | 'tool' | 'system';
  model?: string;
  tokens?: number;
  responseTime?: number;
  metrics?: {
    cpuUsagePercent?: number;
    memUsedBytes?: number;
    netRxBytes?: number;
    netTxBytes?: number;
    bytesReceivedDuringStream?: number;
    toolExecutions?: number;
    conversationTurns?: number;
  };
  raw?: unknown[]; // raw streamed chunks for debug/JSON view
  errorDetails?: unknown; // transient diagnostic info
  toolCalls?: DetectedToolCall[]; // detected tool calls from the model
}

export interface Conversation {
  id: string;
  title: string; // timestamp for now, TODO: auto-generate meaningful titles
  messages: Message[];
  createdAt: string;
  lastActivity: string;
  totalTokens: number;
  selectedModel: string;
  aeonId?: string;
  aeonModified?: boolean;
}

export interface ChatState {
  // Multi-conversation support
  conversations: Record<string, Conversation>;
  currentConversationId: string | null;
  
  // Current conversation state (for backwards compatibility and convenience)
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  selectedModel: string;
  totalTokens: number;
  isTyping: boolean;
  lastActivity: string | null; // Store as ISO string
  activeAbortId: string | null;
  logs: string[];
}
