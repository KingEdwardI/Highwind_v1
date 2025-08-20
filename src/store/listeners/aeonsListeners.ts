import { createConversation, insertSystemMessage, setSelectedModel, attachAeonToConversation, markConversationAeonModified, renameConversation } from '../chatSlice';
import { setView } from '../uiSlice';
import { startChatFromAeon, type Aeon, createAeon, updateAeon, deleteAeon, resetAeonToDefaults } from '../aeonsSlice';
import { setProfile, setToolEnabled, setToolPermission, updateDefaults, updateModelParams, updateAllowlist } from '../devSlice';
import type { RootState } from '../index';
import { format } from 'date-fns';

const AEONS_STORAGE_KEY = 'highwind-aeons';

export const startChatFromAeonListener = {
  actionCreator: startChatFromAeon,
  effect: async (action: any, listenerApi: any) => {
    const { aeonId } = action.payload as { aeonId: string };
    const state = listenerApi.getState() as RootState;
    const aeon = state.aeons.aeons[aeonId] as Aeon | undefined;
    if (!aeon) return;

    // Create conversation using aeon model
    listenerApi.dispatch(createConversation({ model: aeon.model }));
    const afterCreate = listenerApi.getState() as RootState;
    const convId = afterCreate.chat.currentConversationId;
    if (!convId) return;

    // Prefix title with Aeon icon if present
    const iconPrefix = (aeon.icon && aeon.icon.trim().length > 0) ? `${aeon.icon.trim()} ` : '';
    const now = new Date();
    const formattedDate = format(now, 'MMM d, yyyy h:mm a');
    const titled = `${iconPrefix}${formattedDate}`;
    listenerApi.dispatch(renameConversation({ id: convId, title: titled }));

    // Ensure UI switches to chat view
    listenerApi.dispatch(setView('chat'));

    // Copy dev profile
    listenerApi.dispatch(setProfile({ conversationId: convId, profile: JSON.parse(JSON.stringify(aeon.profile)) }));

    // Attach system prompt
    if (aeon.systemPrompt && aeon.systemPrompt.trim().length > 0) {
      listenerApi.dispatch(insertSystemMessage({ content: aeon.systemPrompt, replaceExisting: false }));
    }

    // Attach aeon metadata
    listenerApi.dispatch(attachAeonToConversation({ conversationId: convId, aeonId }));
  }
};

export const aeonsPersistenceListeners = (listenerMiddleware: any ) => {
  const persist = (_action: unknown, api: any) => {
    const state = (api.getState() as RootState);
    try {
      localStorage.setItem(AEONS_STORAGE_KEY, JSON.stringify(state.aeons.aeons));
    } catch {}
  };

  listenerMiddleware.startListening({ actionCreator: createAeon, effect: persist as any });
  listenerMiddleware.startListening({ actionCreator: updateAeon, effect: persist as any });
  listenerMiddleware.startListening({ actionCreator: deleteAeon, effect: persist as any });
  listenerMiddleware.startListening({ actionCreator: resetAeonToDefaults, effect: persist as any });
};

export const loadAeonsFromStorage = (): Record<string, Aeon> => {
  try {
    const str = localStorage.getItem(AEONS_STORAGE_KEY);
    if (!str) return {};
    const data = JSON.parse(str);
    if (data && typeof data === 'object') return data as Record<string, Aeon>;
  } catch {}
  return {};
};

// Mark conversation as modified when its dev/profile or model changes
export const markAeonModifiedListeners = (listenerMiddleware: any) => {
  const markIfAeon = (_action: any, api: any) => {
    const state = api.getState() as RootState;
    const convId = state.chat.currentConversationId;
    if (!convId) return;
    const conv = state.chat.conversations[convId];
    if (!conv?.aeonId) return;
    api.dispatch(markConversationAeonModified(convId));
  };

  listenerMiddleware.startListening({ actionCreator: setToolEnabled, effect: markIfAeon as any });
  listenerMiddleware.startListening({ actionCreator: setToolPermission, effect: markIfAeon as any });
  listenerMiddleware.startListening({ actionCreator: updateDefaults, effect: markIfAeon as any });
  listenerMiddleware.startListening({ actionCreator: updateModelParams, effect: markIfAeon as any });
  listenerMiddleware.startListening({ actionCreator: updateAllowlist, effect: markIfAeon as any });
  listenerMiddleware.startListening({ actionCreator: setSelectedModel, effect: markIfAeon as any });
};


