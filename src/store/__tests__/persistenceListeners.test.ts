import { describe, it, expect, beforeEach, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { chatSlice, addMessage, createConversation, clearMessages } from '../chatSlice';
import { chatListenerMiddleware } from '../chatListeners';

const localStorageMock = {
	getItem: vi.fn(),
	setItem: vi.fn(),
	removeItem: vi.fn(),
	clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
	value: localStorageMock,
});

describe('persistenceListeners', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	const createTestStore = () =>
		configureStore({
			reducer: { chat: chatSlice.reducer },
			middleware: (gdm) => gdm().prepend(chatListenerMiddleware.middleware),
		});

	it('persists conversations on relevant actions', async () => {
		const store = createTestStore();
		store.dispatch(createConversation({}));
		store.dispatch(addMessage({
			id: 'u1', text: 'hello', isUser: true, timestamp: new Date().toISOString(), status: 'sent'
		}));

		await vi.waitFor(() => {
			expect(localStorageMock.setItem).toHaveBeenCalled();
			const payload = (localStorageMock.setItem.mock.calls[0] || [])[1];
			expect(typeof payload).toBe('string');
			const parsed = JSON.parse(payload);
			// Expect sanitized structure without transient fields
			const convIds = Object.keys(parsed);
			expect(convIds.length).toBeGreaterThanOrEqual(1);
			const firstConv = parsed[convIds[0]];
			expect(Array.isArray(firstConv.messages)).toBe(true);
		});
	});

	it('handles clearMessages persistence path', async () => {
		const store = createTestStore();
		store.dispatch(createConversation({}));
		store.dispatch(clearMessages());
		await vi.waitFor(() => {
			expect(localStorageMock.setItem).toHaveBeenCalled();
		});
	});
});


