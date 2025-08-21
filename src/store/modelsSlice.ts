import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface OllamaModelCapabilities {
  modelName: string;
  capabilities: string[];
  hasThinking: boolean;
  // Optional: maximum context window length in tokens
  contextLength?: number;
  // Optional: model parameters reported by Ollama (parsed from /api/show or Modelfile)
  parameters?: Record<string, unknown>;
}

export interface ModelsState {
  ollamaModels: string[];
  openaiModels: string[];
  anthropicModels: string[];
  ollamaCapabilities: Record<string, OllamaModelCapabilities>; // modelName -> capabilities
  isLoading: boolean;
  isLoadingOpenAI: boolean;
  isLoadingAnthropic: boolean;
  error: string | null;
  openaiError: string | null;
  anthropicError: string | null;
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
  openaiModels: [],
  anthropicModels: [],
  ollamaCapabilities: {},
  isLoading: false,
  isLoadingOpenAI: false,
  isLoadingAnthropic: false,
  error: null,
  openaiError: null,
  anthropicError: null,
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

// Model family classification for grouping
type OpenAIModelFamily = 'GPT-5' | 'GPT-4o' | 'GPT-4' | 'GPT-3.5' | 'O-Series' | 'Specialized';

const classifyOpenAIModel = (modelId: string): { family: OpenAIModelFamily; priority: number; isChatModel: boolean } => {
  const id = modelId.toLowerCase();
  
  // Filter out non-chat models
  const nonChatPatterns = [
    'dall-e', 'tts-', 'whisper', 'text-embedding', 'embedding', 'moderation',
    'davinci-002', 'babbage-002', 'realtime', 'audio', 'transcribe', 'image'
  ];
  
  const isChatModel = !nonChatPatterns.some(pattern => id.includes(pattern));
  
  if (!isChatModel) {
    return { family: 'Specialized', priority: 999, isChatModel: false };
  }

  // GPT-5 series (including future models)
  if (id.includes('gpt-5')) {
    const priority = id.includes('nano') ? 3 : id.includes('mini') ? 2 : 1;
    return { family: 'GPT-5', priority, isChatModel: true };
  }
  
  // O-series reasoning models
  if (id.match(/^o[1-4]/) || id.includes('deep-research')) {
    let priority = 5;
    if (id.includes('o1')) priority = 4;
    else if (id.includes('o3')) priority = 2; 
    else if (id.includes('o4')) priority = 1;
    if (id.includes('mini')) priority += 1;
    if (id.includes('pro')) priority -= 1;
    return { family: 'O-Series', priority, isChatModel: true };
  }
  
  // GPT-4o series  
  if (id.includes('gpt-4o') || id.includes('chatgpt-4o')) {
    const priority = id.includes('mini') ? 2 : 1;
    return { family: 'GPT-4o', priority, isChatModel: true };
  }
  
  // GPT-4 series
  if (id.includes('gpt-4')) {
    let priority = 2;
    if (id.includes('turbo')) priority = 1;
    return { family: 'GPT-4', priority, isChatModel: true };
  }
  
  // GPT-3.5 series
  if (id.includes('gpt-3.5')) {
    const priority = id.includes('turbo') ? 1 : 2;
    return { family: 'GPT-3.5', priority, isChatModel: true };
  }
  
  return { family: 'Specialized', priority: 10, isChatModel: true };
};

export const groupOpenAIModels = (modelNames: string[]): ModelGroup[] => {
  // Filter and classify models
  const chatModels = modelNames
    .map(name => ({ name, ...classifyOpenAIModel(name) }))
    .filter(model => model.isChatModel)
    .sort((a, b) => a.priority - b.priority);
  
  // Group by family
  const families: Record<OpenAIModelFamily, string[]> = {
    'GPT-5': [],
    'O-Series': [],
    'GPT-4o': [],
    'GPT-4': [],
    'GPT-3.5': [],
    'Specialized': []
  };
  
  chatModels.forEach(model => {
    families[model.family].push(model.name);
  });
  
  // Return non-empty groups in priority order
  const familyOrder: OpenAIModelFamily[] = ['GPT-5', 'O-Series', 'GPT-4o', 'GPT-4', 'GPT-3.5', 'Specialized'];
  
  return familyOrder
    .filter(family => families[family].length > 0)
    .map(family => ({
      name: family,
      models: families[family]
    }));
};

export const extractOpenAIModelNames = (data: unknown): string[] => {
  if (!isRecord(data)) return [];
  const dataValue = (data as UnknownRecord).data;
  if (!Array.isArray(dataValue)) return [];

  const names: string[] = [];

  for (const item of dataValue) {
    if (!isRecord(item)) continue;
    const idField = item.id;
    if (typeof idField !== 'string') continue;
    
    names.push(idField);
  }

  // Deduplicate while preserving order
  const seen = new Set<string>();
  return names.filter((n) => {
    if (seen.has(n)) return false;
    seen.add(n);
    return true;
  });
};

// Anthropic model family classification for grouping
type AnthropicModelFamily = 'Claude-3.5' | 'Claude-3' | 'Claude-2' | 'Claude-1' | 'Other';

const classifyAnthropicModel = (modelId: string): { family: AnthropicModelFamily; priority: number } => {
  const id = modelId.toLowerCase();
  
  // Claude 3.5 series (latest and most capable)
  if (id.includes('claude-3.5') || id.includes('claude-3-5')) {
    const priority = id.includes('haiku') ? 3 : id.includes('sonnet') ? 2 : 1;
    return { family: 'Claude-3.5', priority };
  }
  
  // Claude 3 series
  if (id.includes('claude-3') || id.includes('claude3')) {
    let priority = 2;
    if (id.includes('opus')) priority = 1;
    else if (id.includes('sonnet')) priority = 2;
    else if (id.includes('haiku')) priority = 3;
    return { family: 'Claude-3', priority };
  }
  
  // Claude 2 series
  if (id.includes('claude-2') || id.includes('claude2')) {
    return { family: 'Claude-2', priority: 1 };
  }
  
  // Claude 1 series (legacy)
  if (id.includes('claude-1') || id.includes('claude1') || id.includes('claude-instant')) {
    return { family: 'Claude-1', priority: 1 };
  }
  
  return { family: 'Other', priority: 10 };
};

export const groupAnthropicModels = (modelNames: string[]): ModelGroup[] => {
  // Classify and sort models
  const classifiedModels = modelNames
    .map(name => ({ name, ...classifyAnthropicModel(name) }))
    .sort((a, b) => a.priority - b.priority);
  
  // Group by family
  const families: Record<AnthropicModelFamily, string[]> = {
    'Claude-3.5': [],
    'Claude-3': [],
    'Claude-2': [],
    'Claude-1': [],
    'Other': []
  };
  
  classifiedModels.forEach(model => {
    families[model.family].push(model.name);
  });
  
  // Return non-empty groups in priority order
  const familyOrder: AnthropicModelFamily[] = ['Claude-3.5', 'Claude-3', 'Claude-2', 'Claude-1', 'Other'];
  
  return familyOrder
    .filter(family => families[family].length > 0)
    .map(family => ({
      name: family,
      models: families[family]
    }));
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
    requestOpenAIModels: (state) => {
      state.isLoadingOpenAI = true;
      state.openaiError = null;
    },
    receiveOpenAIModels: (state, action: PayloadAction<string[]>) => {
      state.isLoadingOpenAI = false;
      state.openaiError = null;
      state.openaiModels = action.payload;
    },
    failOpenAIModels: (state, action: PayloadAction<string>) => {
      state.isLoadingOpenAI = false;
      state.openaiError = action.payload;
    },
    setOllamaModelCapabilities: (state, action: PayloadAction<OllamaModelCapabilities>) => {
      const capability = action.payload;
      state.ollamaCapabilities[capability.modelName] = capability;
    },
    requestAnthropicModels: (state) => {
      state.isLoadingAnthropic = true;
      state.anthropicError = null;
    },
    receiveAnthropicModels: (state, action: PayloadAction<string[]>) => {
      state.isLoadingAnthropic = false;
      state.anthropicError = null;
      state.anthropicModels = action.payload;
    },
    failAnthropicModels: (state, action: PayloadAction<string>) => {
      state.isLoadingAnthropic = false;
      state.anthropicError = action.payload;
    },
  },
  extraReducers: () => {},
});

export const { 
  requestOllamaModels, 
  receiveOllamaModels, 
  failOllamaModels, 
  setOllamaModels,
  requestOpenAIModels,
  receiveOpenAIModels,
  failOpenAIModels,
  setOllamaModelCapabilities,
  requestAnthropicModels,
  receiveAnthropicModels,
  failAnthropicModels
} = modelsSlice.actions;



