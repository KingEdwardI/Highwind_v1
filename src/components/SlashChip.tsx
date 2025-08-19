import React from 'react';

export function SlashChip({
  name,
  fields,
  onChange,
}: {
  name: string;
  fields: { key: string; value: string; required?: boolean }[];
  onChange: (next: { key: string; value: string }[]) => void;
}) {
  const [focus, setFocus] = React.useState(0);
  return (
    <span className="slash-chip" style={{
      display: 'inline-flex', alignItems: 'center', gap: 8,
      padding: '6px 10px', borderRadius: 999,
      backgroundColor: 'var(--gray-3)', border: '1px solid var(--gray-6)'
    }}>
      <span className="chip-name" style={{ fontWeight: 600, opacity: 0.9 }}>/
        {name}
      </span>
      {fields.map((f, idx) => (
        <span key={f.key} className={`chip-field ${idx === focus ? 'is-focus' : ''} ${f.required && !f.value ? 'is-missing' : ''}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ opacity: 0.7 }}>{f.key}:</span>
          <input
            value={f.value}
            onChange={e => onChange(fields.map((x, i) => i === idx ? { ...x, value: e.target.value } : x))}
            onFocus={() => setFocus(idx)}
            onKeyDown={(e) => {
              if (e.key === 'Tab') { e.preventDefault(); setFocus((idx + 1) % fields.length); }
              if (e.key === 'Escape') (e.target as HTMLInputElement).blur();
            }}
            style={{
              background: 'transparent', border: 'none', outline: 'none', color: 'inherit', width: Math.max(24, fields[idx].value.length * 8)
            }}
          />
        </span>
      ))}
    </span>
  );
}


