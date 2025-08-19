// Command parsing logic for chat input

export interface ParsedCommand {
  type: 'tool' | 'system' | 'message';
  name?: string;
  args?: unknown;
  content?: string;
}

export const parseCommand = (input: string): ParsedCommand => {
  const trimmed = input.trim();
  
  // Tool command: :tool-name {json} or :tool-name args
  if (trimmed.startsWith(':')) {
    // System message command: :system <message>
    if (trimmed.startsWith(':system ')) {
      return {
        type: 'system',
        content: trimmed.slice(8).trim()
      };
    }
    
    // Tool command
    const firstSpace = input.indexOf(' ');
    const rawName = firstSpace === -1 ? input.slice(1) : input.slice(1, firstSpace);
    const argsText = firstSpace === -1 ? '' : input.slice(firstSpace + 1).trim();
    
    let args: unknown = {};
    if (argsText) {
      // If looks like JSON, parse; else treat as whitespace/comma-separated tokens
      const looksJson = argsText.startsWith('{') || argsText.startsWith('[') || argsText.includes(':');
      if (looksJson) {
        try { 
          args = JSON.parse(argsText); 
        } catch { 
          args = { input: argsText }; 
        }
      } else {
        // Support ":add 2 3" or ":add 2,3"
        const tokens = argsText.split(/[\s,]+/).filter(Boolean);
        args = tokens;
      }
    }
    
    return {
      type: 'tool',
      name: rawName,
      args
    };
  }
  
  // Regular message
  return {
    type: 'message',
    content: trimmed
  };
};
