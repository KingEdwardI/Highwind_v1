import { z } from 'zod';
const coerceNumbers = (input) => {
    // Accept a variety of shapes: {a,b}, [..], {numbers:[..]}, {input:string}, string
    const nums = [];
    const tryPush = (v) => {
        if (typeof v === 'number' && Number.isFinite(v)) {
            nums.push(v);
            return;
        }
        if (typeof v === 'string' && v.trim() !== '') {
            const direct = Number(v);
            if (Number.isFinite(direct)) {
                nums.push(direct);
                return;
            }
            const match = v.match(/-?\d+(?:\.\d+)?/);
            if (match) {
                const m = Number(match[0]);
                if (Number.isFinite(m))
                    nums.push(m);
            }
        }
    };
    if (Array.isArray(input)) {
        for (const v of input)
            tryPush(v);
        return nums;
    }
    if (typeof input === 'number' && Number.isFinite(input)) {
        nums.push(input);
        return nums;
    }
    if (typeof input === 'object' && input !== null) {
        const rec = input;
        if (rec.a !== undefined && rec.b !== undefined) {
            tryPush(rec.a);
            tryPush(rec.b);
            return nums;
        }
        if (Array.isArray(rec.numbers)) {
            for (const v of rec.numbers)
                tryPush(v);
            return nums;
        }
        if (typeof rec.input === 'string') {
            const tokens = rec.input.split(/[\s,]+/).filter(Boolean);
            for (const t of tokens)
                tryPush(t);
            return nums;
        }
    }
    if (typeof input === 'string') {
        const tokens = input.split(/[\s,]+/).filter(Boolean);
        for (const t of tokens)
            tryPush(t);
        return nums;
    }
    return nums;
};
const argsSchema = z.union([
    z.object({ a: z.number(), b: z.number() }).strict(),
    z.object({ numbers: z.array(z.number().finite().safe()) }).strict(),
    z.object({ input: z.string().min(1) }).strict(),
    z.array(z.unknown()),
    z.number().finite(),
    z.string().min(1),
]);
const resultSchema = z.object({ sum: z.number() });
export const addTool = {
    name: 'add',
    description: 'Return the sum of numbers.',
    title: 'Math: add',
    category: 'text',
    keywords: ['sum', 'math', 'add', 'numbers'],
    aliases: ['sum', 'plus'],
    requiresArgs: true,
    conversationRole: 'terminal',
    autoContinue: 'never',
    argsSchema,
    resultSchema,
    execute: async (args) => {
        const numbers = coerceNumbers(args);
        if (numbers.length === 0) {
            throw new Error('Provide two numbers, e.g. {"a":2,"b":3} or "/add 2 3"');
        }
        const sum = numbers.reduce((acc, n) => acc + n, 0);
        return { sum };
    },
};
//# sourceMappingURL=add.js.map