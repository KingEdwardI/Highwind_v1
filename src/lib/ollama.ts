export type OllamaRole = 'system' | 'user' | 'assistant';

export type OllamaMessage = {
  role: OllamaRole;
  content: string;
};

export type OllamaChatOptions = {
  // Basic parameters
  temperature?: number;
  top_p?: number;
  top_k?: number;
  num_predict?: number;                    // max tokens to generate (replaces max_tokens)
  
  // Context and memory
  num_ctx?: number;                        // context window size
  
  // Repetition control  
  repeat_last_n?: number;                  // lookback window for repetition
  repeat_penalty?: number;                 // penalty strength for repetitions
  
  // Randomness and reproducibility
  seed?: number;                           // random seed (0 = random)
  
  // Advanced sampling
  mirostat?: number;                       // sampling method (0=disabled, 1=v1, 2=v2)
  mirostat_eta?: number;                   // learning rate for Mirostat
  mirostat_tau?: number;                   // target entropy for Mirostat
  tfs_z?: number;                          // tail-free sampling
  min_p?: number;                          // minimum probability threshold
};

export type ChatStreamParams = {
  baseUrl: string;
  model: string;
  messages: OllamaMessage[];
  options?: OllamaChatOptions;
  signal?: AbortSignal;
  onDelta: (text: string) => void;
  onDone: (summary: { totalDurationMs?: number; promptEvalCount?: number; evalCount?: number; bytesReceived?: number }) => void;
  onError: (error: unknown) => void;
  onRawLine?: (obj: unknown) => void;
};

// Stream NDJSON lines from Ollama /api/chat and invoke callbacks
export const chatStream = async ({ baseUrl, model, messages, options, signal, onDelta, onDone, onError, onRawLine }: ChatStreamParams): Promise<void> => {
  try {
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, options, stream: true }),
      signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`Ollama chat failed: ${response.status} ${response.statusText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let totalBytes = 0;

    const summary: { totalDurationMs?: number; promptEvalCount?: number; evalCount?: number } = {};
    let thinkingOpen = false;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      totalBytes += value?.byteLength || 0;
      buffer += decoder.decode(value, { stream: true });
      let newlineIndex: number;
      while ((newlineIndex = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newlineIndex).trim();
        buffer = buffer.slice(newlineIndex + 1);
        if (!line) continue;
        try {
          const json = JSON.parse(line) as Record<string, unknown>;
          if (onRawLine) onRawLine(json);
          const jsonRecord = json as Record<string, unknown>;
          const messageObj = jsonRecord.message as Record<string, unknown> | undefined;
          const content = typeof messageObj?.content === 'string' ? (messageObj?.content as string) : '';
          const thinking = typeof messageObj?.thinking === 'string' ? (messageObj?.thinking as string) : '';

          // Stream thinking tokens wrapped in <think> ... </think> so UI can render them
          if (thinking) {
            if (!thinkingOpen) {
              onDelta(`<think>${thinking}`);
              thinkingOpen = true;
            } else {
              onDelta(thinking);
            }
          }
          // Stream visible content tokens normally
          if (content) {
            onDelta(content);
          }

          if (jsonRecord.done) {
            // Close any open thinking block
            if (thinkingOpen) {
              onDelta(`</think>`);
              thinkingOpen = false;
            }
            const d = jsonRecord;
            if (typeof d.total_duration === 'number') summary.totalDurationMs = d.total_duration / 1_000_000;
            if (typeof d.prompt_eval_count === 'number') summary.promptEvalCount = d.prompt_eval_count;
            if (typeof d.eval_count === 'number') summary.evalCount = d.eval_count;
            onDone({ ...summary, bytesReceived: totalBytes });
          }
        } catch (e) {
          // swallow JSON parse errors for partial lines
        }
      }
    }
  } catch (error) {
    onError(error);
  }
};

export type PullStreamParams = {
  baseUrl: string;
  name: string;
  signal?: AbortSignal;
  onLog: (line: unknown) => void;
  onError: (error: unknown) => void;
  onDone: () => void;
};

// Stream progress logs from /api/pull
export const pullModelStream = async ({ baseUrl, name, signal, onLog, onError, onDone }: PullStreamParams) => {
  try {
    const res = await fetch(`${baseUrl}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
      signal,
    });
    if (!res.ok || !res.body) throw new Error(`Pull failed: ${res.status} ${res.statusText}`);
    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buf = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        try {
          onLog(JSON.parse(line));
        } catch {
          onLog(line);
        }
      }
    }
    onDone();
  } catch (e) {
    onError(e);
  }
};


