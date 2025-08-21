import React from 'react';
import { Badge, Flex, Text, TextField } from '@radix-ui/themes';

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
    <Badge 
      size="2" 
      variant="soft" 
      color="gray"
      style={{ 
        padding: '6px 10px',
        borderRadius: '999px',
        display: 'inline-flex'
      }}
    >
      <Flex align="center" gap="2">
        <Text size="2" weight="medium" style={{ opacity: 0.9 }}>
          /{name}
        </Text>
        {fields.map((f, idx) => (
          <Flex 
            key={f.key} 
            align="center" 
            gap="1"
            className={`chip-field ${idx === focus ? 'is-focus' : ''} ${f.required && !f.value ? 'is-missing' : ''}`}
          >
            <Text size="2" style={{ opacity: 0.7 }}>
              {f.key}:
            </Text>
            <TextField.Root
              size="1"
              variant="soft"
              value={f.value}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(fields.map((x, i) => i === idx ? { ...x, value: e.target.value } : x))}
              onFocus={() => setFocus(idx)}
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                if (e.key === 'Tab') { 
                  e.preventDefault(); 
                  setFocus((idx + 1) % fields.length); 
                }
                if (e.key === 'Escape') {
                  (e.target as HTMLInputElement).blur();
                }
              }}
              style={{
                width: `${Math.max(24, fields[idx].value.length * 8)}px`,
                minWidth: '24px',
                background: 'transparent',
                border: 'none',
                padding: '0 2px'
              }}
            />
          </Flex>
        ))}
      </Flex>
    </Badge>
  );
}


