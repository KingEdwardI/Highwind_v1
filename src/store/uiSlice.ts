import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type ViewName = 'chat' | 'aeon';

export type UIState = {
  view: ViewName;
};

const initialState: UIState = {
  view: 'chat',
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setView: (state, action: PayloadAction<ViewName>) => {
      state.view = action.payload;
    },
  },
});

export const { setView } = uiSlice.actions;
export default uiSlice.reducer;


