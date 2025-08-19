# Redux Store Architecture

This document illustrates the current Redux store structure for the Highwind v2 application, showing the separation of concerns and data flow patterns.

## Store Overview

The application uses Redux Toolkit with a modular slice-based architecture, separating domain concerns into discrete, manageable pieces.

```mermaid
graph TB
    subgraph "Redux Store Architecture"
        Store["🏪 Redux Store<br/>Root State"]
        
        subgraph "State Slices"
            ChatSlice["💬 Chat Slice<br/>• conversations: Record&lt;string, Conversation&gt;<br/>• currentConversationId: string | null<br/>• messages: Message[] (current)<br/>• isLoading: boolean<br/>• error: string | null<br/>• selectedModel: string<br/>• totalTokens: number<br/>• isTyping: boolean<br/>• lastActivity: string<br/>• activeAbortId: string<br/>• logs: string[]"]
            
            ModelsSlice["🤖 Models Slice<br/>• Available models<br/>• Model management<br/>• Provider info"]
            
            SettingsSlice["⚙️ Settings Slice<br/>• settings: AppSettings<br/>• isModalOpen: boolean<br/>• lastSaved: string<br/><br/>AppSettings:<br/>├─ appearance:<br/>│  ├─ autoScroll<br/>│  ├─ showTimestamps<br/>│  └─ theme<br/>├─ credentials:<br/>│  └─ openaiApiKey<br/>└─ chat:<br/>   ├─ maxTokens<br/>   └─ temperature"]
        end
        
        subgraph "Middleware Layer"
            ChatListeners["📡 Chat Listeners<br/>• Message streaming<br/>• Ollama integration<br/>• Response handling"]
            
            ModelsListeners["🔄 Models Listeners<br/>• Model fetching<br/>• Provider updates"]
            
            LoggingMW["📝 Logging Middleware<br/>• Action logging<br/>• Error tracking"]
        end
        
        subgraph "Persistence Layer"
            LocalStorage["💾 localStorage<br/>Settings: 'highwind-settings'<br/>Conversations: 'highwind-conversations'<br/>• Auto-save on changes<br/>• Graceful fallback<br/>• Migration from old format"]
        end
        
        subgraph "UI Components"
            ChatArea["💬 ChatArea<br/>Reads: messages, settings.appearance"]
            StatusBar["📊 StatusBar<br/>Dispatches: openSettingsModal"]
            SettingsModal["⚙️ SettingsModal<br/>Reads: settings, isModalOpen<br/>Dispatches: update* actions"]
            ChatInput["⌨️ ChatInput<br/>Uses: chat settings"]
        end
    end
    
    %% Store connections
    Store --> ChatSlice
    Store --> ModelsSlice  
    Store --> SettingsSlice
    
    %% Middleware connections
    ChatSlice <--> ChatListeners
    ModelsSlice <--> ModelsListeners
    Store --> LoggingMW
    
    %% Persistence connections
    SettingsSlice <--> LocalStorage
    ChatSlice <--> LocalStorage
    
    %% UI connections
    ChatArea --> ChatSlice
    ChatArea --> SettingsSlice
    StatusBar --> SettingsSlice
    SettingsModal --> SettingsSlice
    ChatInput --> SettingsSlice
    
    %% External integrations
    ChatListeners --> Ollama["🦙 Ollama API"]
    SettingsModal --> OpenAI["🤖 OpenAI API<br/>(for testing)"]
    
    %% Styling
    classDef sliceStyle fill:#2d3748,stroke:#4a5568,stroke-width:2px,color:#e2e8f0
    classDef middlewareStyle fill:#2a4365,stroke:#3182ce,stroke-width:2px,color:#e2e8f0
    classDef persistStyle fill:#234e52,stroke:#38b2ac,stroke-width:2px,color:#e2e8f0
    classDef uiStyle fill:#553c9a,stroke:#805ad5,stroke-width:2px,color:#e2e8f0
    classDef externalStyle fill:#744210,stroke:#d69e2e,stroke-width:2px,color:#f7fafc
    
    class ChatSlice,ModelsSlice,SettingsSlice sliceStyle
    class ChatListeners,ModelsListeners,LoggingMW middlewareStyle
    class LocalStorage persistStyle
    class ChatArea,StatusBar,SettingsModal,ChatInput uiStyle
    class Ollama,OpenAI externalStyle
```

## Architecture Principles

### 🎯 **Separation of Concerns**
- **Chat Slice**: Domain logic for conversations, messages, and chat state
- **Models Slice**: Model management and provider information
- **Settings Slice**: Application preferences, credentials, and UI state

### 🔄 **Data Flow Patterns**
1. **UI Components** dispatch actions to slices
2. **Listener Middleware** handles side effects (API calls, streaming)
3. **Settings** auto-persist to localStorage on changes
4. **Components** subscribe to relevant slice state

### 💾 **Persistence Strategy**
- **Settings**: localStorage with graceful fallback
- **Chat History**: Multi-conversation localStorage persistence with automatic migration
- **Models**: Fetched on demand, cached in state

## Key Design Decisions

### ✅ **Settings Decoupling**
Previously, UI preferences were mixed with chat domain logic. The new `settingsSlice` provides:
- Clean separation of concerns
- Persistent storage with automatic saves  
- Type-safe configuration structure
- Modal state management

### ✅ **Middleware Architecture**
Listener middleware handles:
- Async operations (API calls)
- Side effects (streaming responses)
- External integrations (Ollama, OpenAI)

### ✅ **Type Safety**
- Redux Toolkit with TypeScript
- Strongly typed state shapes
- Type-safe action creators
- Proper error handling

## State Structure

```typescript
interface RootState {
  chat: {
    conversations: Record<string, Conversation>
    currentConversationId: string | null
    messages: Message[] // current conversation messages
    isLoading: boolean
    error: string | null
    selectedModel: string
    totalTokens: number
    isTyping: boolean
    lastActivity: string | null
    activeAbortId: string | null
    logs: string[]
  }
  
  models: {
    // Model management state
  }
  
  settings: {
    settings: {
      appearance: {
        autoScroll: boolean
        showTimestamps: boolean
        theme: 'dark' | 'light' | 'auto'
      }
      credentials: {
        openaiApiKey: string
      }
      chat: {
        maxTokens: number
        temperature: number
      }
    }
    isModalOpen: boolean
    lastSaved: string | null
  }
}
```

## Benefits of This Architecture

🏗️ **Modular** - Each slice handles a specific domain  
🔒 **Type-Safe** - Full TypeScript coverage with proper typing  
💾 **Persistent** - Settings automatically saved and restored  
🧪 **Testable** - Pure reducers and isolated side effects  
📈 **Scalable** - Easy to add new slices and features  
🔄 **Maintainable** - Clear data flow and separation of concerns  

## Future Considerations

- ✅ **Chat History Persistence**: Multi-conversation localStorage with automatic migration (completed)
- **Conversation Management UI**: Add sidebar for browsing/switching conversations
- **User Profiles**: Extend settings for multiple user configurations  
- **Theme System**: Expand appearance settings for dynamic theming
- **Offline Support**: Add service worker integration for offline functionality
