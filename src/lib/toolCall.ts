export type DetectedToolCall = {
  name: string;
  args: unknown;
  raw: string;
  format?: string; // For debugging/logging which parser matched
};

export type ParseInput = {
  text?: string;           // Raw message text
  toolCalls?: unknown[];   // OpenAI tool_calls array
  response?: unknown;      // Full response object
};

/**
 * Comprehensive tool call detection supporting multiple LLM formats
 * 
 * Supported formats:
 * 1. OpenAI tool_calls array in response object
 * 2. Pipe-delimited: >||name|args||<
 * 3. XML: <call tool="name">args</call>
 * 4. Self-closing XML: <call tool="name" />
 * 5. Alternative XML: <tool name="name">args</tool>
 * 6. Function calls: function_name(args)
 * 7. JSON function calls: {"function": "name", "arguments": {...}}
 * 8. Bracket notation: [tool_name: args]
 * 9. At-mention style: @tool_name args
 * 10. Plain text patterns: "Call tool_name with args"
 * 11. Markdown code blocks with tool calls
 */
export const detectToolCalls = (input: string | ParseInput): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  
  // Handle both legacy string input and new ParseInput object
  let text = '';
  let toolCalls: unknown[] = [];
  let response: unknown = null;
  
  if (typeof input === 'string') {
    text = input;
  } else {
    text = input.text || '';
    toolCalls = input.toolCalls || [];
    response = input.response;
  }

  if (!text && !toolCalls.length && !response) return calls;

  // 1. OpenAI tool_calls array format (highest priority)
  calls.push(...parseOpenAIToolCalls(toolCalls, response));
  
  // 2. Various text-based formats
  if (text) {
    calls.push(...parsePipeDelimitedCalls(text));
    calls.push(...parseXMLToolCalls(text));
    calls.push(...parseFunctionCallSyntax(text));
    calls.push(...parseJSONFunctionCalls(text));
    calls.push(...parseBracketNotation(text));
    calls.push(...parseAtMentionStyle(text));
    calls.push(...parseMarkdownCodeBlocks(text));
    calls.push(...parsePlainTextPatterns(text));
  }
  
  return calls;
};

/**
 * Parse pipe-delimited tool calls: >||name|args||<
 * This is our preferred custom format - distinctive and unambiguous
 */
const parsePipeDelimitedCalls = (text: string): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  
  // Match >||name|args||< where args can be JSON or simple text
  const pipeRegex = />\|\|([a-zA-Z_][a-zA-Z0-9_]*)\|([^|]*)\|\|</g;
  let match;
  
  while ((match = pipeRegex.exec(text)) !== null) {
    const name = match[1].trim();
    const argsStr = match[2].trim();
    
    calls.push({
      name,
      args: parseArgs(argsStr),
      raw: match[0],
      format: 'pipe-delimited'
    });
  }
  
  return calls;
};

/**
 * Parse OpenAI-style tool_calls array from response object
 * Format: [{id, type: "function", function: {name, arguments}}]
 */
const parseOpenAIToolCalls = (toolCalls: unknown[], response: unknown): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  
  // Try direct tool_calls array first
  if (Array.isArray(toolCalls)) {
    for (const call of toolCalls) {
      const parsed = parseOpenAICall(call);
      if (parsed) calls.push({ ...parsed, format: 'openai-direct' });
    }
  }
  
  // Try extracting from response object
  if (response && typeof response === 'object' && response !== null) {
    const responseObj = response as Record<string, unknown>;
    const responseCalls = responseObj.tool_calls;
    
    if (Array.isArray(responseCalls)) {
      for (const call of responseCalls) {
        const parsed = parseOpenAICall(call);
        if (parsed) calls.push({ ...parsed, format: 'openai-response' });
      }
    }
  }
  
  return calls;
};

const parseOpenAICall = (call: unknown): DetectedToolCall | null => {
  if (!call || typeof call !== 'object') return null;
  
  const callObj = call as Record<string, unknown>;
  const func = callObj.function;
  
  if (!func || typeof func !== 'object') return null;
  
  const funcObj = func as Record<string, unknown>;
  const name = funcObj.name;
  const argsStr = funcObj.arguments;
  
  if (typeof name !== 'string') return null;
  
  let args: unknown = {};
  if (typeof argsStr === 'string' && argsStr.trim()) {
    try {
      args = JSON.parse(argsStr);
    } catch {
      args = argsStr; // Fallback to raw string
    }
  } else if (argsStr) {
    args = argsStr;
  }
  
  return {
    name: name.trim(),
    args,
    raw: JSON.stringify(call)
  };
};

/**
 * Parse XML-style tool calls
 * Handles: <call tool="name">args</call>, <call tool="name" />, <tool name="name">args</tool>
 */
const parseXMLToolCalls = (text: string): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  
  // Standard XML format: <call tool="name">args</call>
  const standardXML = /<call\s+tool="([^"]+)"\s*>([\s\S]*?)<\/call>/gi;
  let match;
  while ((match = standardXML.exec(text)) !== null) {
    calls.push({
      name: match[1].trim(),
      args: parseArgs(match[2].trim()),
      raw: match[0],
      format: 'xml-standard'
    });
  }
  
  // Self-closing XML: <call tool="name" />
  const selfClosingXML = /<call\s+tool="([^"]+)"\s*\/>/gi;
  while ((match = selfClosingXML.exec(text)) !== null) {
    calls.push({
      name: match[1].trim(),
      args: {},
      raw: match[0],
      format: 'xml-self-closing'
    });
  }
  
  // Alternative XML: <tool name="name">args</tool>
  const altXML = /<tool\s+name="([^"]+)"\s*>([\s\S]*?)<\/tool>/gi;
  while ((match = altXML.exec(text)) !== null) {
    calls.push({
      name: match[1].trim(),
      args: parseArgs(match[2].trim()),
      raw: match[0],
      format: 'xml-alt'
    });
  }
  
  return calls;
};

/**
 * Parse function call syntax: function_name(args)
 */
const parseFunctionCallSyntax = (text: string): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  
  // Match function calls: get_time(), add(1, 2), say("hello")
  const funcRegex = /\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)/g;
  let match;
  
  while ((match = funcRegex.exec(text)) !== null) {
    const name = match[1];
    const argsStr = match[2].trim();
    
    // Skip common programming constructs that aren't tool calls
    if (isCommonNonToolFunction(name)) continue;
    
    let args: unknown = {};
    if (argsStr) {
      // Try to parse as JSON array or object, fallback to string
      try {
        if (argsStr.startsWith('{') || argsStr.startsWith('[')) {
          args = JSON.parse(argsStr);
        } else {
          // Try to parse as function arguments
          args = parseFunctionArgs(argsStr);
        }
      } catch {
        args = argsStr;
      }
    }
    
    calls.push({
      name,
      args,
      raw: match[0],
      format: 'function-call'
    });
  }
  
  return calls;
};

/**
 * Parse JSON function call objects: {"function": "name", "arguments": {...}}
 */
const parseJSONFunctionCalls = (text: string): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  
  // Look for JSON objects with function/arguments structure
  const jsonRegex = /\{[^{}]*"function"\s*:\s*"([^"]+)"[^{}]*\}/g;
  let match;
  
  while ((match = jsonRegex.exec(text)) !== null) {
    try {
      const obj = JSON.parse(match[0]);
      if (obj.function && typeof obj.function === 'string') {
        calls.push({
          name: obj.function,
          args: obj.arguments || obj.args || {},
          raw: match[0],
          format: 'json-function'
        });
      }
    } catch {
      // Skip malformed JSON
    }
  }
  
  return calls;
};

/**
 * Parse bracket notation: [tool_name: args]
 */
const parseBracketNotation = (text: string): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  
  const bracketRegex = /\[([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*([^\]]*)\]/g;
  let match;
  
  while ((match = bracketRegex.exec(text)) !== null) {
    calls.push({
      name: match[1].trim(),
      args: parseArgs(match[2].trim()),
      raw: match[0],
      format: 'bracket-notation'
    });
  }
  
  return calls;
};

/**
 * Parse at-mention style: @tool_name args
 */
const parseAtMentionStyle = (text: string): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  
  const atRegex = /@([a-zA-Z_][a-zA-Z0-9_]*)\s+([^\n]*)/g;
  let match;
  
  while ((match = atRegex.exec(text)) !== null) {
    calls.push({
      name: match[1],
      args: parseArgs(match[2].trim()),
      raw: match[0],
      format: 'at-mention'
    });
  }
  
  return calls;
};

/**
 * Parse markdown code blocks containing tool calls
 */
const parseMarkdownCodeBlocks = (text: string): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  
  // Look for ```tool or ```json blocks that might contain tool calls
  const codeBlockRegex = /```(?:tool|json)?\n?([\s\S]*?)```/g;
  let match;
  
  while ((match = codeBlockRegex.exec(text)) !== null) {
    const blockContent = match[1].trim();
    
    // Try to parse as JSON first
    try {
      const parsed = JSON.parse(blockContent);
      if (parsed.tool || parsed.function || parsed.name) {
        calls.push({
          name: parsed.tool || parsed.function || parsed.name,
          args: parsed.args || parsed.arguments || parsed.parameters || {},
          raw: match[0],
          format: 'markdown-code'
        });
      }
    } catch {
      // Try other parsers on the block content
      const subCalls = detectToolCalls(blockContent);
      calls.push(...subCalls.map(call => ({ ...call, format: 'markdown-nested' })));
    }
  }
  
  return calls;
};

/**
 * Parse plain text patterns like "Call tool_name with args"
 */
const parsePlainTextPatterns = (text: string): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  
  // Pattern: "Call tool_name with args" or "Use tool_name to do something"
  const patterns = [
    /(?:call|use|invoke|execute)\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+(?:with|using)\s+([^\n.]*)/gi,
    /(?:call|use|invoke|execute)\s+the\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+(?:tool|function)\s*(?:with)?\s*([^\n.]*)?/gi
  ];
  
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      calls.push({
        name: match[1],
        args: parseArgs(match[2] || ''),
        raw: match[0],
        format: 'plain-text'
      });
    }
  }
  
  return calls;
};

/**
 * Helper to parse various argument formats into structured data
 */
const parseArgs = (argsStr: string): unknown => {
  if (!argsStr || !argsStr.trim()) return {};
  
  const trimmed = argsStr.trim();
  
  // Try JSON parsing first
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || 
      (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      return JSON.parse(trimmed);
    } catch {
      // Fall through to other methods
    }
  }
  
  // Try key=value parsing
  if (trimmed.includes('=')) {
    const obj: Record<string, string> = {};
    const pairs = trimmed.split(/[,&]/);
    for (const pair of pairs) {
      const [key, value] = pair.split('=').map(s => s.trim());
      if (key && value) {
        obj[key] = value;
      }
    }
    if (Object.keys(obj).length > 0) return obj;
  }
  
  // Return as single string argument
  return trimmed;
};

/**
 * Helper to parse function call arguments
 */
const parseFunctionArgs = (argsStr: string): unknown => {
  if (!argsStr.trim()) return {};
  
  try {
    // For simple cases like: "hello", 123, true
    if (argsStr.includes(',')) {
      // Multiple arguments - create an array
      const args = argsStr.split(',').map(arg => {
        const trimmed = arg.trim();
        // Try to parse each argument
        if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
          return trimmed.slice(1, -1); // Remove quotes
        }
        if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
          return trimmed.slice(1, -1); // Remove quotes
        }
        if (trimmed === 'true') return true;
        if (trimmed === 'false') return false;
        if (trimmed === 'null') return null;
        if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);
        if (/^\d*\.\d+$/.test(trimmed)) return parseFloat(trimmed);
        return trimmed;
      });
      return args;
    } else {
      // Single argument
      const trimmed = argsStr.trim();
      if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
        return trimmed.slice(1, -1);
      }
      if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
        return trimmed.slice(1, -1);
      }
      if (trimmed === 'true') return true;
      if (trimmed === 'false') return false;
      if (trimmed === 'null') return null;
      if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);
      if (/^\d*\.\d+$/.test(trimmed)) return parseFloat(trimmed);
      return trimmed;
    }
  } catch {
    return argsStr;
  }
};

/**
 * Helper to identify common programming functions that aren't tool calls
 */
const isCommonNonToolFunction = (name: string): boolean => {
  const commonFunctions = [
    'console', 'log', 'error', 'warn', 'info', 'debug',
    'JSON', 'parse', 'stringify', 'Object', 'Array', 
    'Math', 'Date', 'String', 'Number', 'Boolean',
    'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval',
    'require', 'import', 'export', 'function', 'return',
    'if', 'else', 'for', 'while', 'do', 'switch', 'case',
    'try', 'catch', 'finally', 'throw', 'new', 'class',
    'extends', 'implements', 'interface', 'type', 'const',
    'let', 'var', 'async', 'await', 'Promise', 'then'
  ];
  
  return commonFunctions.includes(name.toLowerCase());
};


