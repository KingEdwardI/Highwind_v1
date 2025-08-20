import { describe, it, expect, beforeEach } from 'vitest';
import { chatSlice, 
  addMessage, 
  appendToMessageText,
  updateMessageStatus,
  setMessageError,
  newConversation,
  clearMessages,
  setLoading,
  setError
} from '../index';
import type { ChatState, Message, Conversation } from '../types';

describe('chatSlice', () => {
  let initialState: ChatState;

  beforeEach(() => {
    initialState = chatSlice.getInitialState();
  });

  describe('initial state', () => {
    it('has correct initial structure', () => {
      expect(initialState).toMatchObject({
        messages: [],
        conversations: {},
        currentConversationId: null,
        selectedModel: 'llama2', // Actual default value
        isLoading: false,
        error: null,
        isTyping: false,
        activeAbortId: null,
        logs: [],
        totalTokens: 0,
        lastActivity: null
      });
    });
  });

  describe('message actions', () => {
    it('adds a message correctly', () => {
      const message: Message = {
        id: 'msg1',
        text: 'Hello world',
        isUser: true,
        status: 'sent',
        timestamp: new Date().toISOString()
      };

      const newState = chatSlice.reducer(initialState, addMessage(message));

      expect(newState.messages).toHaveLength(1);
      expect(newState.messages[0]).toEqual(message);
      expect(newState.lastActivity).toBeDefined();
      expect(newState.totalTokens).toBe(0); // No tokens in this message
    });

    it('adds message with tokens and updates total', () => {
      const message: Message = {
        id: 'msg1',
        text: 'Response',
        isUser: false,
        status: 'sent',
        tokens: 150,
        timestamp: new Date().toISOString()
      };

      const newState = chatSlice.reducer(initialState, addMessage(message));

      expect(newState.totalTokens).toBe(150);
    });

    it('appends text to existing message', () => {
      // First add a message
      const message: Message = {
        id: 'msg1',
        text: 'Hello',
        isUser: true,
        status: 'sending',
        timestamp: new Date().toISOString()
      };
      let state = chatSlice.reducer(initialState, addMessage(message));

      // Then append to it
      state = chatSlice.reducer(state, appendToMessageText({ id: 'msg1', delta: ' world' }));

      expect(state.messages[0].text).toBe('Hello world');
    });

    it('only appends to messages with sending status', () => {
      // Add a message with sent status
      const message: Message = {
        id: 'msg1',
        text: 'Hello',
        isUser: true,
        status: 'sent',
        timestamp: new Date().toISOString()
      };
      let state = chatSlice.reducer(initialState, addMessage(message));

      // Try to append to it
      state = chatSlice.reducer(state, appendToMessageText({ id: 'msg1', delta: ' world' }));

      // Text should not change
      expect(state.messages[0].text).toBe('Hello');
    });

    it('updates message status', () => {
      const message: Message = {
        id: 'msg1',
        text: 'Hello',
        isUser: true,
        status: 'sending',
        timestamp: new Date().toISOString()
      };
      let state = chatSlice.reducer(initialState, addMessage(message));

      state = chatSlice.reducer(state, updateMessageStatus({ id: 'msg1', status: 'sent' }));

      expect(state.messages[0].status).toBe('sent');
    });

    it('sets message error correctly', () => {
      const message: Message = {
        id: 'msg1',
        text: 'Hello',
        isUser: true,
        status: 'sending',
        timestamp: new Date().toISOString()
      };
      let state = chatSlice.reducer(initialState, addMessage(message));

      state = chatSlice.reducer(state, setMessageError({ 
        id: 'msg1', 
        message: 'Network error',
        details: { code: 500 }
      }));

      const updatedMessage = state.messages[0];
      expect(updatedMessage.text).toBe('Error: Network error');
      expect(updatedMessage.status).toBe('failed');
      expect(updatedMessage.model).toBe('Error');
      expect(updatedMessage.errorDetails).toEqual({ code: 500 });
    });
  });

  describe('conversation actions', () => {
    it('creates new conversation', () => {
      // newConversation doesn't take parameters - it creates internally
      const newState = chatSlice.reducer(initialState, newConversation());

      // Should create a new conversation with auto-generated ID
      expect(newState.currentConversationId).toBeDefined();
      expect(newState.currentConversationId).not.toBeNull();
      
      // Should have a conversation with that ID
      const conversationId = newState.currentConversationId!;
      expect(newState.conversations[conversationId]).toBeDefined();
      expect(newState.conversations[conversationId].messages).toEqual([]);
      expect(newState.conversations[conversationId].totalTokens).toBe(0);
      
      // Should reset messages and tokens
      expect(newState.messages).toEqual([]);
      expect(newState.totalTokens).toBe(0);
    });

    it('clears messages', () => {
      // First add some messages
      const message: Message = {
        id: 'msg1',
        text: 'Hello',
        isUser: true,
        status: 'sent',
        timestamp: new Date().toISOString()
      };
      let state = chatSlice.reducer(initialState, addMessage(message));

      // Then clear them
      state = chatSlice.reducer(state, clearMessages());

      expect(state.messages).toHaveLength(0);
      expect(state.totalTokens).toBe(0);
    });
  });

  describe('state actions', () => {
    it('sets loading state', () => {
      const newState = chatSlice.reducer(initialState, setLoading(true));

      expect(newState.isLoading).toBe(true);
    });

    it('sets error state', () => {
      const error = 'Something went wrong';
      const newState = chatSlice.reducer(initialState, setError(error));

      expect(newState.error).toBe(error);
    });

    it('clears error when set to null', () => {
      // First set an error
      let state = chatSlice.reducer(initialState, setError('Error'));
      expect(state.error).toBe('Error');

      // Then clear it
      state = chatSlice.reducer(state, setError(null));
      expect(state.error).toBeNull();
    });
  });

  describe('conversation sync', () => {
    it('syncs message changes to current conversation', () => {
      // First create a conversation
      let state = chatSlice.reducer(initialState, newConversation());
      const conversationId = state.currentConversationId!;

      // Add a message
      const message: Message = {
        id: 'msg1',
        text: 'Hello',
        isUser: true,
        status: 'sent',
        timestamp: new Date().toISOString()
      };
      state = chatSlice.reducer(state, addMessage(message));

      // Check that conversation was synced
      expect(state.conversations[conversationId].messages).toHaveLength(1);
      expect(state.conversations[conversationId].messages[0]).toEqual(message);
      expect(state.conversations[conversationId].lastActivity).toBeDefined();
    });
  });
});
