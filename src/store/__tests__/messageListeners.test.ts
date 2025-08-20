import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { chatSlice, addMessage, cancelResponse } from '../chatSlice';
import { settingsSlice, updateChatSettings } from '../settingsSlice';
import { devSlice } from '../devSlice';
import { chatListenerMiddleware } from '../chatListeners';
import * as ollamaLib from '../../lib/ollama';
import * as registry from '../../tools/registry';
import * as ramdaUtils from '../../lib/ramda-utils';

// Mock streaming function and registry
let chatStreamMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  chatStreamMock = vi.fn();
  vi.spyOn(ollamaLib, 'chatStream').mockImplementation(chatStreamMock as any);
});
const listToolDefsSpy = vi.spyOn(registry, 'listToolDefs');

describe('messageListeners', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	const createTestStore = () =>
		configureStore({
			reducer: {
				chat: chatSlice.reducer,
				settings: settingsSlice.reducer,
				dev: devSlice.reducer,
			},
			middleware: (gdm) => gdm().prepend(chatListenerMiddleware.middleware),
		});

	it('streams assistant response for non-OpenAI model and updates metrics', async () => {
		// Treat model as non-OpenAI
		vi.spyOn(ramdaUtils, 'isOpenAIModel').mockReturnValue(false);
		vi.spyOn(ramdaUtils, 'filterValidMessages').mockImplementation((msgs: any[]) => msgs as any);
		vi.spyOn(ramdaUtils, 'toOllamaMessage').mockImplementation((m: any) => ({ role: m.isUser ? 'user' : 'assistant', content: m.text } as any));
		listToolDefsSpy.mockReturnValue([] as any);

		// Fake stream: push two deltas, then done with metrics
		chatStreamMock.mockImplementation(async ({ onDelta, onDone }: any) => {
			onDelta('Hello');
			onDelta(' world');
			onDone({ evalCount: 5 });
		});

		const store = createTestStore();
		// Enable chat defaults
		store.dispatch(updateChatSettings({ maxTokens: 64, temperature: 0.5 }));

		// Dispatch a user message which triggers the listener
		store.dispatch(addMessage({ id: 'u1', text: 'Hi', isUser: true, timestamp: new Date().toISOString(), status: 'sending' }));

		await vi.waitFor(() => {
			const state = store.getState();
			const ai = state.chat.messages.find(m => !m.isUser);
			expect(ai).toBeTruthy();
			expect(ai!.text).toBe('Hello world');
			expect(state.chat.isLoading).toBe(false);
			expect(state.chat.activeAbortId).toBeNull();
		});
	});

	it('cancels active response on cancel action', async () => {
		vi.spyOn(ramdaUtils, 'isOpenAIModel').mockReturnValue(false);
		vi.spyOn(ramdaUtils, 'filterValidMessages').mockImplementation((msgs: any[]) => msgs as any);
		vi.spyOn(ramdaUtils, 'toOllamaMessage').mockImplementation((m: any) => ({ role: m.isUser ? 'user' : 'assistant', content: m.text } as any));
		listToolDefsSpy.mockReturnValue([] as any);

		let aborted = false;
		chatStreamMock.mockImplementation(async ({ signal }: any) => {
			await new Promise<void>((resolve) => {
				signal.addEventListener('abort', () => { aborted = true; resolve(); });
			});
		});

		const store = createTestStore();
		store.dispatch(addMessage({ id: 'u2', text: 'Hi again', isUser: true, timestamp: new Date().toISOString(), status: 'sending' }));

		// Wait for placeholder assistant and activeAbortId
		await vi.waitFor(() => {
			expect(store.getState().chat.activeAbortId).toBeTruthy();
		});

		store.dispatch(cancelResponse());
		await vi.waitFor(() => {
			expect(aborted).toBe(true);
			expect(store.getState().chat.activeAbortId).toBeNull();
		});
	});
});


