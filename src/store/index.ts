import { configureStore } from '@reduxjs/toolkit';
import { chatSlice, loadConversations } from './chatSlice.ts';
import { modelsSlice } from './modelsSlice.ts';
import { settingsSlice } from './settingsSlice.ts';
import { chatListenerMiddleware, loadPersistedConversations } from './chatListeners';
import { modelsListenerMiddleware } from './modelsListeners.ts';
import { loggingMiddleware, errorLoggingMiddleware } from './loggingMiddleware';
import { toolSlice } from './toolSlice.ts';
import { toolListenerMiddleware } from './toolListeners.ts';
import { devSlice } from './devSlice.ts';
import { registerBuiltinTools } from '../tools/registerBuiltins';
import { aeonsSlice } from './aeonsSlice.ts';
import { uiSlice } from './uiSlice.ts';
import { loadAeonsFromStorage } from './listeners/aeonsListeners.ts';
import permissionSlice from './permissionSlice.ts';

export const store = configureStore({
  reducer: {
    chat: chatSlice.reducer,
    models: modelsSlice.reducer,
    settings: settingsSlice.reducer,
    tools: toolSlice.reducer,
    dev: devSlice.reducer,
    aeons: aeonsSlice.reducer,
    ui: uiSlice.reducer,
    permissions: permissionSlice,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // All values are now serializable
      },
    })
    .prepend(chatListenerMiddleware.middleware)
    .prepend(modelsListenerMiddleware.middleware)
    .prepend(toolListenerMiddleware.middleware)
    .concat(loggingMiddleware)
    .concat(errorLoggingMiddleware),
  devTools: {
    name: 'Highwind Chat',
    trace: true,
    traceLimit: 25,
  },
});

// Register builtin tools once at startup
registerBuiltinTools();

// Load persisted conversations on store initialization
const persistedConversations = loadPersistedConversations();
if (Object.keys(persistedConversations).length > 0) {
  store.dispatch(loadConversations(persistedConversations));
  console.log('Loaded persisted conversations:', Object.keys(persistedConversations).length);
}

// Load persisted aeons
const persistedAeons = loadAeonsFromStorage();
if (Object.keys(persistedAeons).length > 0) {
  store.dispatch(aeonsSlice.actions.loadAeons(persistedAeons));
}

// Debug logging to check if store is working
console.log('Redux store initialized:', store.getState());

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
