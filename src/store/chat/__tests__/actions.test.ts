import { describe, it, expect, beforeEach } from 'vitest';
import { messageActions, conversationActions, stateActions, devActions } from '../actions';
import type { ChatState, Message, Conversation } from '../types';

describe('chat actions', () => {
  let initialState: ChatState;

  beforeEach(() => {
    initialState = {
      messages: [],
      conversations: {},
      currentConversationId: null,
      selectedModel: 'gpt-4',
      totalTokens: 0,
      lastActivity: null,
      isLoading: false,
      isTyping: false,
      error: null,
      activeAbortId: null,
      logs: []
    };
  });

  describe('messageActions', () => {
    it('addMessage adds message and updates state', () => {
      const message: Message = {
        id: '1',
        text: 'Hello',
        isUser: true,
        timestamp: '2024-01-01T00:00:00.000Z',
        status: 'sent'
      };

      const newState = { ...initialState };
      messageActions.addMessage(newState, { payload: message, type: 'addMessage' });

      expect(newState.messages).toHaveLength(1);
      expect(newState.messages[0]).toEqual(message);
      expect(newState.lastActivity).toBeTruthy(); // Sets to current time
      expect(newState.totalTokens).toBe(0);
    });

    it('addMessage with tokens updates total tokens', () => {
      const message: Message = {
        id: '1',
        text: 'Hello',
        isUser: true,
        timestamp: '2024-01-01T00:00:00.000Z',
        status: 'sent',
        tokens: 10
      };

      const newState = { ...initialState };
      messageActions.addMessage(newState, { payload: message, type: 'addMessage' });

      expect(newState.totalTokens).toBe(10);
    });

    it('appendToMessageText appends delta to existing message', () => {
      const message: Message = {
        id: '1',
        text: 'Hello',
        isUser: true,
        timestamp: '2024-01-01T00:00:00.000Z',
        status: 'sending'
      };

      const newState = { ...initialState, messages: [message] };
      messageActions.appendToMessageText(newState, { 
        payload: { id: '1', delta: ' world' }, 
        type: 'appendToMessageText' 
      });

      expect(newState.messages[0].text).toBe('Hello world');
    });

    it('appendToMessageText only updates sending status messages', () => {
      const message: Message = {
        id: '1',
        text: 'Hello',
        isUser: true,
        timestamp: '2024-01-01T00:00:00.000Z',
        status: 'sent'
      };

      const newState = { ...initialState, messages: [message] };
      messageActions.appendToMessageText(newState, { 
        payload: { id: '1', delta: ' world' }, 
        type: 'appendToMessageText' 
      });

      expect(newState.messages[0].text).toBe('Hello');
    });

    it('updateMessageStatus updates message status', () => {
      const message: Message = {
        id: '1',
        text: 'Hello',
        isUser: true,
        timestamp: '2024-01-01T00:00:00.000Z',
        status: 'sending'
      };

      const newState = { ...initialState, messages: [message] };
      messageActions.updateMessageStatus(newState, { 
        payload: { id: '1', status: 'sent' }, 
        type: 'updateMessageStatus' 
      });

      expect(newState.messages[0].status).toBe('sent');
    });

    it('clearMessages resets messages and related state', () => {
      const message: Message = {
        id: '1',
        text: 'Hello',
        isUser: true,
        timestamp: '2024-01-01T00:00:00.000Z',
        status: 'sent'
      };

      const newState = { ...initialState, messages: [message], totalTokens: 100, lastActivity: '2024-01-01T00:00:00.000Z' };
      messageActions.clearMessages(newState, { payload: undefined, type: 'clearMessages' });

      expect(newState.messages).toHaveLength(0);
      expect(newState.totalTokens).toBe(0);
      expect(newState.lastActivity).toBeNull();
    });

    it('insertSystemMessage adds system message at beginning', () => {
      const userMessage: Message = {
        id: '1',
        text: 'Hello',
        isUser: true,
        timestamp: '2024-01-01T00:00:00.000Z',
        status: 'sent'
      };

      const newState = { ...initialState, messages: [userMessage] };
      messageActions.insertSystemMessage(newState, { 
        payload: { content: 'You are a helpful assistant' }, 
        type: 'insertSystemMessage' 
      });

      expect(newState.messages).toHaveLength(2);
      expect(newState.messages[0].kind).toBe('system');
      expect(newState.messages[0].text).toBe('You are a helpful assistant');
      expect(newState.messages[1]).toBe(userMessage);
    });

    it('insertSystemMessage replaces existing system messages when replaceExisting is true', () => {
      const systemMessage1: Message = {
        id: 'sys1',
        text: 'Old system message',
        isUser: false,
        timestamp: '2024-01-01T00:00:00.000Z',
        kind: 'system',
        status: 'sent'
      };

      const userMessage: Message = {
        id: '1',
        text: 'Hello',
        isUser: true,
        timestamp: '2024-01-01T00:00:00.000Z',
        status: 'sent'
      };

      const newState = { ...initialState, messages: [systemMessage1, userMessage] };
      messageActions.insertSystemMessage(newState, { 
        payload: { content: 'New system message', replaceExisting: true }, 
        type: 'insertSystemMessage' 
      });

      expect(newState.messages).toHaveLength(2);
      expect(newState.messages[0].kind).toBe('system');
      expect(newState.messages[0].text).toBe('New system message');
      expect(newState.messages[1]).toBe(userMessage);
    });
  });

  describe('conversationActions', () => {
    it('createConversation creates new conversation and resets state', () => {
      const newState = { ...initialState, messages: [{ id: '1', text: 'old', isUser: true, timestamp: '2024-01-01T00:00:00.000Z', status: 'sent' }] };
      
      conversationActions.createConversation(newState, { 
        payload: { model: 'llama2' }, 
        type: 'createConversation' 
      });

      expect(newState.currentConversationId).toBeTruthy();
      expect(newState.messages).toHaveLength(0);
      expect(newState.selectedModel).toBe('llama2');
      expect(newState.totalTokens).toBe(0);
      expect(newState.isLoading).toBe(false);
      expect(newState.error).toBeNull();
    });

    it('switchConversation does nothing for non-existent conversation', () => {
      const conversation: Conversation = {
        id: 'conv1',
        title: 'Test Conversation',
        messages: [{ id: '1', text: 'Hello', isUser: true, timestamp: '2024-01-01T00:00:00.000Z', status: 'sent' }],
        createdAt: '2024-01-01T00:00:00.000Z',
        lastActivity: '2024-01-01T00:00:00.000Z',
        totalTokens: 50,
        selectedModel: 'llama2'
      };

      const newState = { 
        ...initialState, 
        conversations: { conv1: conversation },
        currentConversationId: 'conv1',
        messages: conversation.messages,
        totalTokens: 50,
        selectedModel: 'llama2'
      };

      // Try to switch to a non-existent conversation
      conversationActions.switchConversation(newState, { 
        payload: 'conv2', 
        type: 'switchConversation' 
      });

      // Should not change state since conv2 doesn't exist
      expect(newState.currentConversationId).toBe('conv1');
      expect(newState.messages).toEqual(conversation.messages);
      expect(newState.totalTokens).toBe(50);
      expect(newState.selectedModel).toBe('llama2');
    });

    it('switchConversation switches to existing conversation', () => {
      const conversation1: Conversation = {
        id: 'conv1',
        title: 'Test Conversation 1',
        messages: [{ id: '1', text: 'Hello', isUser: true, timestamp: '2024-01-01T00:00:00.000Z', status: 'sent' }],
        createdAt: '2024-01-01T00:00:00.000Z',
        lastActivity: '2024-01-01T00:00:00.000Z',
        totalTokens: 50,
        selectedModel: 'llama2'
      };

      const conversation2: Conversation = {
        id: 'conv2',
        title: 'Test Conversation 2',
        messages: [{ id: '2', text: 'Hi there', isUser: true, timestamp: '2024-01-01T00:00:00.000Z', status: 'sent' }],
        createdAt: '2024-01-01T00:00:00.000Z',
        lastActivity: '2024-01-01T00:00:00.000Z',
        totalTokens: 25,
        selectedModel: 'gpt-4'
      };

      const newState = { 
        ...initialState, 
        conversations: { conv1: conversation1, conv2: conversation2 },
        currentConversationId: 'conv1',
        messages: conversation1.messages,
        totalTokens: 50,
        selectedModel: 'llama2'
      };

      // Switch to conv2
      conversationActions.switchConversation(newState, { 
        payload: 'conv2', 
        type: 'switchConversation' 
      });

      expect(newState.currentConversationId).toBe('conv2');
      expect(newState.messages).toEqual(conversation2.messages);
      expect(newState.totalTokens).toBe(25);
      expect(newState.selectedModel).toBe('gpt-4');
    });
  });

  describe('stateActions', () => {
    it('setLoading updates loading state', () => {
      const newState = { ...initialState };
      stateActions.setLoading(newState, { 
        payload: true, 
        type: 'setLoading' 
      });

      expect(newState.isLoading).toBe(true);
    });

    it('setError updates error state', () => {
      const newState = { ...initialState };
      const error = 'Something went wrong';
      stateActions.setError(newState, { 
        payload: error, 
        type: 'setError' 
      });

      expect(newState.error).toBe(error);
    });

    it('setSelectedModel updates model selection', () => {
      const newState = { ...initialState };
      stateActions.setSelectedModel(newState, { 
        payload: 'llama2', 
        type: 'setSelectedModel' 
      });

      expect(newState.selectedModel).toBe('llama2');
    });
  });
});
