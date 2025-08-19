import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface ModelsState {
  ollamaModels: string[];
  isLoading: boolean;
  error: string | null;
}

export interface ModelGroup {
  name: string;
  models: string[];
}

export const groupOllamaModels = (modelNames: string[]): ModelGroup[] => {
  const groups: Record<string, string[]> = {
    'Llama': [],
    'Mistral': [],
    'Gemma': [],
    'DeepSeek': [],
    'Qwen': [],
    'Vision Models': [],
    'Small Models': [],
    'Other': []
  };

  for (const modelName of modelNames) {
    const name = modelName.toLowerCase();
    
    // Llama family
    if (name.includes('llama') || name.includes('dolphin')) {
      groups['Llama'].push(modelName);
      continue;
    }
    
    // Mistral family
    if (name.includes('mistral') || name.includes('mixtral')) {
      groups['Mistral'].push(modelName);
      continue;
    }
    
    // Gemma family
    if (name.includes('gemma')) {
      groups['Gemma'].push(modelName);
      continue;
    }
    
    // DeepSeek family
    if (name.includes('deepseek')) {
      groups['DeepSeek'].push(modelName);
      continue;
    }
    
    // Qwen family
    if (name.includes('qwen')) {
      groups['Qwen'].push(modelName);
      continue;
    }
    
    // Vision models
    if (name.includes('llava') || name.includes('vision') || name.includes('qwen2.5vl')) {
      groups['Vision Models'].push(modelName);
      continue;
    }
    
    // Small models
    if (name.includes('smollm') || name.includes('tinyllama') || name.includes('phi') || name.includes('olmo')) {
      groups['Small Models'].push(modelName);
      continue;
    }
    
    // Everything else
    groups['Other'].push(modelName);
  }

  // Return only non-empty groups, sorted by name
  return Object.entries(groups)
    .filter(([_, models]) => models.length > 0)
    .map(([name, models]) => ({
      name,
      models: models.sort()
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

const initialState: ModelsState = {
  ollamaModels: [],
  isLoading: false,
  error: null,
};

// Narrowing helpers for unknown JSON
type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

export const extractOllamaModelNames = (data: unknown): string[] => {
  if (!isRecord(data)) return [];
  const modelsValue = (data as UnknownRecord).models;
  if (!Array.isArray(modelsValue)) return [];

  const names: string[] = [];

  for (const item of modelsValue) {
    if (!isRecord(item)) continue;
    const modelField = item.model;
    const nameField = item.name;
    const modelName = typeof modelField === 'string'
      ? modelField
      : typeof nameField === 'string'
        ? nameField
        : null;
    if (!modelName) continue;
    names.push(modelName);
  }

  // Deduplicate while preserving order
  const seen = new Set<string>();
  return names.filter((n) => {
    if (seen.has(n)) return false;
    seen.add(n);
    return true;
  });
};

export const modelsSlice = createSlice({
  name: 'models',
  initialState,
  reducers: {
    requestOllamaModels: (state) => {
      state.isLoading = true;
      state.error = null;
    },
    receiveOllamaModels: (state, action: PayloadAction<string[]>) => {
      state.isLoading = false;
      state.error = null;
      state.ollamaModels = action.payload;
    },
    failOllamaModels: (state, action: PayloadAction<string>) => {
      state.isLoading = false;
      state.error = action.payload;
    },
    setOllamaModels: (state, action: PayloadAction<string[]>) => {
      state.ollamaModels = action.payload;
      state.error = null;
    },
  },
  extraReducers: () => {},
});

export const { requestOllamaModels, receiveOllamaModels, failOllamaModels, setOllamaModels } = modelsSlice.actions;

export default modelsSlice.reducer;


