import { configureStore } from '@reduxjs/toolkit';
import { chatSlice, loadConversations } from './chatSlice.ts';
import { modelsSlice } from './modelsSlice.ts';
import { settingsSlice } from './settingsSlice.ts';
import { chatListenerMiddleware, loadPersistedConversations } from './chatListeners';
import { modelsListenerMiddleware } from './modelsListeners.ts';
import { loggingMiddleware, errorLoggingMiddleware } from './loggingMiddleware';

export const store = configureStore({
  reducer: {
    chat: chatSlice.reducer,
    models: modelsSlice.reducer,
    settings: settingsSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // All values are now serializable
      },
    })
    .prepend(chatListenerMiddleware.middleware)
    .prepend(modelsListenerMiddleware.middleware)
    .concat(loggingMiddleware)
    .concat(errorLoggingMiddleware),
  devTools: {
    name: 'Highwind Chat',
    trace: true,
    traceLimit: 25,
  },
});

// Load persisted conversations on store initialization
const persistedConversations = loadPersistedConversations();
if (Object.keys(persistedConversations).length > 0) {
  store.dispatch(loadConversations(persistedConversations));
  console.log('Loaded persisted conversations:', Object.keys(persistedConversations).length);
}

// Debug logging to check if store is working
console.log('Redux store initialized:', store.getState());

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
