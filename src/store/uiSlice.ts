import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type ViewName = 'chat' | 'aeon' | 'settings';

interface XRayMode {
  enabled: boolean;
  expandedMessages: string[]; // Message IDs that are expanded
  showSystemPrompt: boolean;
  showStreamingChunks: boolean;
  showStateInspector: boolean;
  filters: {
    showChunks: boolean;
    showPermissions: boolean;
    showTimings: boolean;
  };
}

export type UIState = {
  view: ViewName;
  xrayMode: XRayMode;
};

const initialState: UIState = {
  view: 'chat',
  xrayMode: {
    enabled: false,
    expandedMessages: [],
    showSystemPrompt: false,
    showStreamingChunks: false,
    showStateInspector: false,
    filters: {
      showChunks: true,
      showPermissions: true,
      showTimings: true,
    },
  },
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setView: (state, action: PayloadAction<ViewName>) => {
      state.view = action.payload;
    },
    toggleXRayMode: (state) => {
      state.xrayMode.enabled = !state.xrayMode.enabled;
    },
    setXRayMode: (state, action: PayloadAction<boolean>) => {
      state.xrayMode.enabled = action.payload;
    },
    toggleMessageExpanded: (state, action: PayloadAction<string>) => {
      const messageId = action.payload;
      const index = state.xrayMode.expandedMessages.indexOf(messageId);
      if (index >= 0) {
        state.xrayMode.expandedMessages.splice(index, 1);
      } else {
        state.xrayMode.expandedMessages.push(messageId);
      }
    },
    setXRayFilter: (state, action: PayloadAction<{ filter: keyof XRayMode['filters']; value: boolean }>) => {
      state.xrayMode.filters[action.payload.filter] = action.payload.value;
    },
    toggleSystemPrompt: (state) => {
      state.xrayMode.showSystemPrompt = !state.xrayMode.showSystemPrompt;
    },
    toggleStreamingChunks: (state) => {
      state.xrayMode.showStreamingChunks = !state.xrayMode.showStreamingChunks;
    },
    toggleStateInspector: (state) => {
      state.xrayMode.showStateInspector = !state.xrayMode.showStateInspector;
    },
  },
});

export const { 
  setView,
  toggleXRayMode,
  setXRayMode,
  toggleMessageExpanded,
  setXRayFilter,
  toggleSystemPrompt,
  toggleStreamingChunks,
  toggleStateInspector,
} = uiSlice.actions;


