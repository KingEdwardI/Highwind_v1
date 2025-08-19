import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface ToolInvocation {
  id: string;
  name: string;
  args: unknown;
  timestamp: string;
  initiatedBy?: 'user' | 'assistant';
}

export interface ToolResultMessage {
  id: string;
  name: string;
  args: unknown;
  ok: boolean;
  result?: unknown;
  error?: { message: string };
  durationMs: number;
}

export interface ToolState {
  // Reserved for future tool state
}

const initialState: ToolState = {};

export const toolSlice = createSlice({
  name: 'tools',
  initialState,
  reducers: {
    invokeTool: (_state, _action: PayloadAction<ToolInvocation>) => {
      // effects-only, handled in middleware
    },
  },
});

export const { invokeTool } = toolSlice.actions;
export default toolSlice.reducer;


