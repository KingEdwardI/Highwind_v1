import { describe, it, expect, beforeEach, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { chatSlice, createConversation } from '../chatSlice';
import { settingsSlice, updateChatSettings } from '../settingsSlice';
import { chatListenerMiddleware } from '../chatListeners';

// Stub localStorage to avoid cross-test pollution
const localStorageMock = {
	getItem: vi.fn(),
	setItem: vi.fn(),
	removeItem: vi.fn(),
	clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
	value: localStorageMock,
});

describe('conversationListeners', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	const createTestStore = () =>
		configureStore({
			reducer: {
				chat: chatSlice.reducer,
				settings: settingsSlice.reducer,
			},
			middleware: (gdm) => gdm().prepend(chatListenerMiddleware.middleware),
		});

	it('injects system message on conversation creation when enabled', async () => {
		const store = createTestStore();
		// Enable system message via settings
		store.dispatch(updateChatSettings({ systemMessage: { enabled: true, defaultPrompt: 'Hello system' } }));

		store.dispatch(createConversation({}));

		await vi.waitFor(() => {
			const state = store.getState();
			// Expect a system message to be inserted at the start
			expect(state.chat.messages.length).toBeGreaterThanOrEqual(1);
			expect(state.chat.messages[0].kind).toBe('system');
			expect(state.chat.messages[0].text).toBe('Hello system');
		});
	});
});


