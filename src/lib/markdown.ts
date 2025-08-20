/**
 * Normalize assistant markdown before rendering.
 * - Closes unbalanced code fences
 * - Converts triple backticks with odd spacing
 * - Dedents overly indented blocks
 */
export const normalizeMarkdown = (raw: string): string => {
  if (!raw) return "";
  let text = raw.replace(/```\s+([a-zA-Z0-9_-]+)\s*\n/g, '```$1\n');

  // Dedent common indentation (up to 4 spaces) across lines
  const lines = text.split(/\r?\n/);
  const indents = lines
    .filter(l => l.trim().length > 0)
    .map(l => l.match(/^\s*/)?.[0].length ?? 0);
  const minIndent = indents.length ? Math.min(...indents) : 0;
  if (minIndent > 1 && minIndent <= 4) {
    text = lines.map(l => l.slice(Math.min(minIndent, l.match(/^\s*/)?.[0].length ?? 0))).join('\n');
  }

  // Ensure code fences are balanced
  const fenceCount = (text.match(/```/g) || []).length;
  if (fenceCount % 2 === 1) {
    text += '\n```';
  }

  // Note: Removed problematic list formatting regex that was breaking question marks
  // and adding unwanted newlines. Markdown renderers handle list spacing naturally.

  return text;
};


