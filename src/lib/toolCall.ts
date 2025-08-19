export type DetectedToolCall = {
  name: string;
  args: unknown;
  raw: string;
};

// Very small helper to detect <call tool="NAME">{...}</call> blocks
export const detectToolCalls = (text: string): DetectedToolCall[] => {
  const calls: DetectedToolCall[] = [];
  if (!text) return calls;

  const re = /<call\s+tool="([^"]+)"\s*>([\s\S]*?)<\/call>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const name = match[1].trim();
    const body = match[2].trim();
    let args: unknown = {};
    if (body) {
      try {
        args = JSON.parse(body);
      } catch {
        // Fallback: pass raw text body directly when not valid JSON
        args = body;
      }
    }
    calls.push({ name, args, raw: match[0] });
  }
  return calls;
};


