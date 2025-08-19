import React from 'react';
import { Box, Text } from '@radix-ui/themes';
import { listToolDefs } from '../tools/registry';
import type { RegisteredTool } from '../tools/types';

type Cmd = {
  name: string;
  title: string;
  category: string;
  hint?: string;
  keywords?: string[];
  requiresArgs?: boolean;
};

const toCmd = (t: RegisteredTool): Cmd => ({
  name: t.name,
  title: t.title || t.name,
  category: t.category || 'tool',
  hint: t.description,
  keywords: t.keywords || [],
  requiresArgs: !!t.requiresArgs,
});

const fuzz = (c: Cmd, q: string) => {
  if (!q) return 1;
  const hay = [c.name, c.title, ...(c.keywords ?? [])].join(' ').toLowerCase();
  let p = 0;
  for (const ch of q) {
    const at = hay.indexOf(ch, p);
    if (at < 0) return 0;
    p = at + 1;
  }
  return q.length / (p + 1);
};

export const useCommandItems = (query: string) => {
  const cmds = React.useMemo(() => listToolDefs().map(toCmd), []);
  return React.useMemo(() => {
    const q = query.replace(/^:/, '').toLowerCase();
    return cmds
      .map((c) => ({ c, score: fuzz(c, q) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.c)
      .slice(0, 8);
  }, [query, cmds]);
};

export function CommandMenu({
  query,
  visible,
  index,
  onIndex,
  onPick,
}: {
  query: string;
  visible: boolean;
  index: number;
  onIndex: (i: number) => void;
  onPick: (c: Cmd) => void;
}) {
  const items = useCommandItems(query);

  if (!visible) return null;
  if (!query.startsWith(':')) return null;
  if (!items.length) return null;

  return (
    <Box
      role="listbox"
      className="command-menu"
      style={{
        position: 'absolute',
        bottom: 'calc(100% + 8px)', // render above the input container with spacing
        left: 'var(--space-page-x)',
        backgroundColor: 'var(--gray-2)',
        border: '1px solid var(--gray-6)',
        borderRadius: 8,
        padding: 6,
        width: 380,
        boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
        zIndex: 1000,
      }}
    >
      {items.map((c, idx) => (
        <Box
          key={c.name}
          role="option"
          aria-selected={idx === index}
          onMouseEnter={() => onIndex(idx)}
          onMouseDown={(e) => { e.preventDefault(); onPick(c); }}
          className={`command-item ${idx === index ? 'is-active' : ''}`}
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            gap: 6,
            padding: '8px 10px',
            borderRadius: 6,
            backgroundColor: idx === index ? 'var(--gray-3)' : 'transparent',
            cursor: 'pointer',
          }}
        >
          <Text size="2" style={{ fontWeight: 500 }}>
            {c.name}
          </Text>
          <Text size="1" color="gray">
            • {c.category}
          </Text>
          {c.hint && (
            <Text size="1" color="gray" style={{ gridColumn: '1 / -1' }}>
              {c.hint}
            </Text>
          )}
        </Box>
      ))}
      <Box style={{ paddingTop: 6, borderTop: '1px solid var(--gray-6)', marginTop: 6 }}>
        <Text size="1" color="gray">↑/↓ select • Enter insert • ⌘↵ run if no args</Text>
      </Box>
    </Box>
  );
}


