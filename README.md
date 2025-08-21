# Highwind v2

A powerful desktop chat application built with Tauri, React, and TypeScript. Features a modular architecture with support for multiple AI providers (OpenAI, Anthropic, Ollama) and an extensible tool system.

## 🚀 Features

- **Multi-Provider Support**: Seamlessly switch between OpenAI, Anthropic, and Ollama models
- **Tool System**: Extensible tool framework supporting multiple call formats
- **Redux Architecture**: Clean state management with Redux Toolkit
- **Modern UI**: Built with Radix UI components and custom theming
- **Desktop Native**: Tauri-powered for optimal performance
- **Developer Tools**: Built-in debugging tools and state inspector

## 📋 Prerequisites

- Node.js 18+ and pnpm
- Rust and Cargo (for Tauri)
- Ollama (optional, for local models)

## 🛠️ Setup

1. **Clone the repository**
   ```bash
   git clone [repository-url]
   cd Highwind_v2
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Configure API Keys** (optional)
   - OpenAI: Add your API key in Settings → Credentials
   - Anthropic: Configure in the app settings
   - Ollama: Ensure Ollama is running locally

## 🏃 Running the Application

### Development Mode

**Web Development** (faster for UI work):
```bash
pnpm dev
```

**Desktop Development** (full Tauri app):
```bash
pnpm tauri dev
```

### Production Build

```bash
pnpm build
pnpm tauri build
```

## 🧪 Testing

```bash
# Run all tests
pnpm test

# Watch mode
pnpm test:watch

# UI test runner
pnpm test:ui
```

## 📁 Project Structure

```
src/
├── adapters/         # External service adapters (MCP server)
├── components/       # React components
│   ├── messages/     # Message display components
│   ├── aeonEditor/   # Aeon editor components
│   ├── devmenu/      # Developer tools
│   └── ...          # Other UI components
├── lib/             # Utility functions and helpers
├── services/        # Service layer (storage, MCP)
├── store/           # Redux store and slices
│   ├── chat/        # Chat state management
│   └── listeners/   # Redux middleware
├── tools/           # Tool system
│   ├── builtins/    # Built-in tools
│   └── providerAdapters/ # AI provider adapters
└── theme.ts         # Theme configuration
```

## 🏗️ Architecture

### State Management
The app uses Redux Toolkit with a modular slice architecture:
- **Chat Slice**: Manages conversations, messages, and chat state
- **Models Slice**: Handles AI model selection and management
- **Settings Slice**: Application preferences and credentials
- **UI Slice**: UI state (current view, modals)
- **Dev Slice**: Developer tools and debugging state

### Tool System
Supports multiple tool call formats:
- XML: `<call tool="add">{"a": 1, "b": 2}</call>`
- Function: `add(1, 2)`
- JSON: `{"function": "add", "arguments": {"a": 1, "b": 2}}`
- At-mention: `@add 1 2`
- Plain text: `Call add with 1 and 2`

### Middleware
- **Chat Listeners**: Handle message streaming and tool execution
- **Models Listeners**: Manage model fetching and updates
- **Persistence Listeners**: Auto-save conversations and settings

## 🎨 Theming

The app uses a custom theme system built on CSS variables with Radix UI integration. Theme tokens are defined in `theme.ts` and include:
- Color scales (gray, green, accent colors)
- Layout dimensions
- Typography settings

## 🔧 Configuration

### Environment Variables
- `VITE_OLLAMA_BASE_URL`: Ollama server URL (default: http://localhost:11434)

### Dev Tools
Press `Ctrl+Shift+D` to open the developer menu with:
- Conversation inspector
- State viewer
- Tool management
- Network allowlist

## 🤝 Contributing

1. Check existing issues and PRs
2. Create a feature branch
3. Make your changes with tests
4. Ensure all tests pass
5. Submit a PR with clear description

### Code Style
- TypeScript with strict mode
- Functional components with hooks
- Ramda for functional utilities
- Prefer `unknown` over `any`

## 📝 Current Status

- **Version**: 0.1.0 (Alpha)
- **Active Development**: Yes
- See `AUDIT_REPORT.md` for detailed project analysis
- See `CONSOLIDATION_PLANS.md` for improvement roadmap

## 📄 License

[License information to be added]

## 🙏 Acknowledgments

Built with:
- [Tauri](https://tauri.app/) - Desktop framework
- [React](https://react.dev/) - UI library
- [Redux Toolkit](https://redux-toolkit.js.org/) - State management
- [Radix UI](https://www.radix-ui.com/) - Component library
- [Vite](https://vitejs.dev/) - Build tool