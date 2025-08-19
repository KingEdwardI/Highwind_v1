import type { ToolDefinition } from '../../tools/types';

const coerceNumbers = (input: unknown): number[] => {
  // Accept a variety of shapes: {a,b}, [..], {numbers:[..]}, {input:string}, string
  const nums: number[] = [];
  const tryPush = (v: unknown) => {
    if (typeof v === 'number' && Number.isFinite(v)) nums.push(v);
    else if (typeof v === 'string' && v.trim() !== '') {
      const n = Number(v);
      if (Number.isFinite(n)) nums.push(n);
    }
  };

  if (Array.isArray(input)) {
    for (const v of input) tryPush(v);
    return nums;
  }

  if (typeof input === 'object' && input !== null) {
    const rec = input as Record<string, unknown>;
    if (rec.a !== undefined && rec.b !== undefined) {
      tryPush(rec.a);
      tryPush(rec.b);
      return nums;
    }
    if (Array.isArray(rec.numbers)) {
      for (const v of rec.numbers as unknown[]) tryPush(v);
      return nums;
    }
    if (typeof rec.input === 'string') {
      const tokens = rec.input.split(/[\s,]+/).filter(Boolean);
      for (const t of tokens) tryPush(t);
      return nums;
    }
  }

  if (typeof input === 'string') {
    const tokens = input.split(/[\s,]+/).filter(Boolean);
    for (const t of tokens) tryPush(t);
    return nums;
  }

  return nums;
};

export const addTool: ToolDefinition<unknown, { sum: number }> = {
  name: 'add',
  description: 'Return the sum of two numbers.',
  execute: async (args) => {
    const numbers = coerceNumbers(args);
    if (numbers.length === 0) {
      throw new Error('Provide two numbers, e.g. {"a":2,"b":3} or "/add 2 3"');
    }
    const sum = numbers.reduce((acc, n) => acc + n, 0);
    return { sum };
  },
};


