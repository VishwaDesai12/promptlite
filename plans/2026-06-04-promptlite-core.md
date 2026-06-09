# PromptLite Core Library — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a shared TypeScript npm package (`@promptlite/core`) that compresses AI prompts using rule-based compression, counts tokens, and optionally calls a BYOK AI model for semantic enhancement.

**Architecture:** Monorepo root with `packages/core` as the foundation library. The browser and VS Code extensions (Plans 2 & 3) will both import from this package. Rule-based compression runs free with no API key; AI enhancement requires the user to supply their own key (BYOK).

**Tech Stack:** TypeScript 5, gpt-tokenizer (token counting), Jest + ts-jest (tests), npm workspaces (monorepo)

---

## File Map

| File | Responsibility |
|---|---|
| `package.json` (root) | npm workspaces monorepo config |
| `packages/core/package.json` | Core lib dependencies + scripts |
| `packages/core/tsconfig.json` | TypeScript config |
| `packages/core/jest.config.js` | Jest config |
| `packages/core/src/index.ts` | Public exports |
| `packages/core/src/compress.ts` | Main `compress()` function |
| `packages/core/src/tokenizer.ts` | `countTokens()` + `estimateCost()` |
| `packages/core/src/rules/phrases.ts` | Verbose phrase → concise phrase map |
| `packages/core/src/rules/fillers.ts` | Filler word + hedge phrase removal |
| `packages/core/src/rules/patterns.ts` | Regex-based prompt transformations |
| `packages/core/src/rules/code-aware.ts` | Split code blocks, apply rules to text only |
| `packages/core/src/ai-client.ts` | BYOK API client (Anthropic + OpenAI) |
| `packages/core/tests/tokenizer.test.ts` | Token counter tests |
| `packages/core/tests/rules.test.ts` | Rule engine tests |
| `packages/core/tests/compress.test.ts` | Integration tests for compress() |

---

## Task 1: Monorepo + Package Setup

**Files:**
- Create: `package.json` (root)
- Create: `packages/core/package.json`
- Create: `packages/core/tsconfig.json`
- Create: `packages/core/jest.config.js`

- [ ] **Step 1: Create root package.json**

```json
{
  "name": "promptlite",
  "private": true,
  "workspaces": ["packages/*"],
  "scripts": {
    "test": "npm run test --workspaces --if-present",
    "build": "npm run build --workspaces --if-present"
  }
}
```

- [ ] **Step 2: Create packages/core/package.json**

```json
{
  "name": "@promptlite/core",
  "version": "0.1.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "files": ["dist"],
  "scripts": {
    "build": "tsc",
    "test": "jest",
    "test:watch": "jest --watch"
  },
  "dependencies": {
    "gpt-tokenizer": "^2.1.2"
  },
  "devDependencies": {
    "@types/jest": "^29.5.0",
    "jest": "^29.5.0",
    "ts-jest": "^29.1.0",
    "typescript": "^5.0.0"
  }
}
```

- [ ] **Step 3: Create packages/core/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 4: Create packages/core/jest.config.js**

```js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.ts'],
};
```

- [ ] **Step 5: Install dependencies**

```bash
cd packages/core && npm install
```

Expected: `node_modules` created, `gpt-tokenizer` present.

- [ ] **Step 6: Commit**

```bash
git add package.json packages/core/package.json packages/core/tsconfig.json packages/core/jest.config.js
git commit -m "chore: init promptlite monorepo with core package scaffold"
```

---

## Task 2: Token Counter

**Files:**
- Create: `packages/core/src/tokenizer.ts`
- Create: `packages/core/tests/tokenizer.test.ts`

- [ ] **Step 1: Write the failing tests**

`packages/core/tests/tokenizer.test.ts`:
```typescript
import { countTokens, estimateCost } from '../src/tokenizer';

test('counts tokens for a simple phrase', () => {
  expect(countTokens('Hello world')).toBeGreaterThan(0);
});

test('returns 0 for empty string', () => {
  expect(countTokens('')).toBe(0);
});

test('longer text has more tokens than shorter', () => {
  const short = countTokens('Fix bug');
  const long = countTokens('Can you please help me to understand how I should fix this bug in my code?');
  expect(long).toBeGreaterThan(short);
});

test('estimateCost returns positive number for non-zero tokens', () => {
  expect(estimateCost(1000, 'gpt-4o')).toBeCloseTo(0.0025, 5);
  expect(estimateCost(1000, 'gpt-4o-mini')).toBeCloseTo(0.00015, 6);
  expect(estimateCost(1000, 'claude-3-5-sonnet')).toBeCloseTo(0.003, 5);
  expect(estimateCost(1000, 'claude-haiku')).toBeCloseTo(0.00025, 6);
});

test('estimateCost returns 0 for 0 tokens', () => {
  expect(estimateCost(0, 'gpt-4o')).toBe(0);
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd packages/core && npx jest tests/tokenizer.test.ts
```

Expected: FAIL — `Cannot find module '../src/tokenizer'`

- [ ] **Step 3: Implement tokenizer.ts**

`packages/core/src/tokenizer.ts`:
```typescript
import { encode } from 'gpt-tokenizer';

export type SupportedModel = 'gpt-4o' | 'gpt-4o-mini' | 'claude-3-5-sonnet' | 'claude-haiku';

const COST_PER_TOKEN: Record<SupportedModel, number> = {
  'gpt-4o': 2.50 / 1_000_000,
  'gpt-4o-mini': 0.15 / 1_000_000,
  'claude-3-5-sonnet': 3.00 / 1_000_000,
  'claude-haiku': 0.25 / 1_000_000,
};

export function countTokens(text: string): number {
  if (!text) return 0;
  return encode(text).length;
}

export function estimateCost(tokens: number, model: SupportedModel): number {
  return tokens * COST_PER_TOKEN[model];
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
cd packages/core && npx jest tests/tokenizer.test.ts
```

Expected: PASS — 5 tests passed.

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/tokenizer.ts packages/core/tests/tokenizer.test.ts
git commit -m "feat(core): add token counter and cost estimator"
```

---

## Task 3: Phrase Replacement Rules

**Files:**
- Create: `packages/core/src/rules/phrases.ts`
- Create: `packages/core/tests/rules.test.ts` (first section)

- [ ] **Step 1: Write failing tests**

`packages/core/tests/rules.test.ts`:
```typescript
import { applyPhraseReplacements } from '../src/rules/phrases';

describe('applyPhraseReplacements', () => {
  test('replaces "in order to" with "to"', () => {
    expect(applyPhraseReplacements('in order to fix this')).toBe('to fix this');
  });

  test('replaces "can you please" with empty', () => {
    expect(applyPhraseReplacements('can you please explain recursion')).toBe('explain recursion');
  });

  test('replaces "I need you to" with empty', () => {
    expect(applyPhraseReplacements('I need you to write a function')).toBe('write a function');
  });

  test('replaces "utilize" with "use"', () => {
    expect(applyPhraseReplacements('utilize this method')).toBe('use this method');
  });

  test('is case-insensitive', () => {
    expect(applyPhraseReplacements('In Order To succeed')).toBe('to succeed');
  });

  test('does not double-space after removal', () => {
    const result = applyPhraseReplacements('can you please help');
    expect(result).not.toContain('  ');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd packages/core && npx jest tests/rules.test.ts
```

Expected: FAIL — `Cannot find module '../src/rules/phrases'`

- [ ] **Step 3: Create src/rules/phrases.ts**

```typescript
const PHRASE_MAP: [string, string][] = [
  ['in order to', 'to'],
  ['due to the fact that', 'because'],
  ['at this point in time', 'now'],
  ['in the event that', 'if'],
  ['with regard to', 'about'],
  ['on the other hand', 'however'],
  ['for the purpose of', 'to'],
  ['in spite of the fact that', 'although'],
  ['it is important to note that', 'note:'],
  ['please note that', 'note:'],
  ['as a result of', 'because'],
  ['in addition to', 'also'],
  ['a large number of', 'many'],
  ['a majority of', 'most'],
  ['at the present time', 'now'],
  ['in the near future', 'soon'],
  ['in terms of', 'for'],
  ['as per', 'per'],
  ['utilize', 'use'],
  ['I would like to', 'I want to'],
  ['I was wondering if', 'Can'],
  ['would you be able to', 'can you'],
  ['could you please', ''],
  ['can you please', ''],
  ['I need you to', ''],
  ['I want you to', ''],
  ['make sure to', ''],
  ['feel free to', ''],
  ['let me know if you have any questions', ''],
  ['let me know if you need anything else', ''],
  ['please let me know', ''],
  ['thank you in advance', ''],
  ['thank you', ''],
  ['thanks', ''],
];

export function applyPhraseReplacements(text: string): string {
  let result = text;
  for (const [from, to] of PHRASE_MAP) {
    result = result.replace(new RegExp(from, 'gi'), to);
  }
  return result.replace(/\s{2,}/g, ' ').trim();
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
cd packages/core && npx jest tests/rules.test.ts
```

Expected: PASS — 6 tests passed.

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/rules/phrases.ts packages/core/tests/rules.test.ts
git commit -m "feat(core): add verbose phrase replacement rules"
```

---

## Task 4: Filler Word Removal

**Files:**
- Create: `packages/core/src/rules/fillers.ts`
- Modify: `packages/core/tests/rules.test.ts` (append new describe block)

- [ ] **Step 1: Append failing tests to rules.test.ts**

Add this block at the bottom of `packages/core/tests/rules.test.ts`:
```typescript
import { removeFillerWords } from '../src/rules/fillers';

describe('removeFillerWords', () => {
  test('removes "basically" from text', () => {
    expect(removeFillerWords('basically fix the bug')).toBe('fix the bug');
  });

  test('removes "I think" hedge phrase', () => {
    expect(removeFillerWords('I think this should work')).toBe('this should work');
  });

  test('removes "actually" from middle of sentence', () => {
    expect(removeFillerWords('this is actually broken')).toBe('this is broken');
  });

  test('removes "just" standalone', () => {
    expect(removeFillerWords('just do it simply')).toBe('do it');
  });

  test('does not mangle technical terms containing filler substrings', () => {
    expect(removeFillerWords('useEffect actually runs')).toBe('useEffect runs');
  });
});
```

- [ ] **Step 2: Run to confirm new tests fail**

```bash
cd packages/core && npx jest tests/rules.test.ts
```

Expected: FAIL on the new `removeFillerWords` tests only.

- [ ] **Step 3: Create src/rules/fillers.ts**

```typescript
const FILLER_WORDS = [
  'basically', 'essentially', 'actually', 'really', 'very',
  'quite', 'rather', 'somewhat', 'honestly', 'literally',
  'obviously', 'clearly', 'certainly', 'simply', 'just',
];

const HEDGE_PHRASES = [
  'I think,?\\s*',
  'I believe,?\\s*',
  'I feel,?\\s*',
  'I guess,?\\s*',
  'I suppose,?\\s*',
  'in my opinion,?\\s*',
  'it seems like,?\\s*',
  'it appears that,?\\s*',
];

export function removeFillerWords(text: string): string {
  let result = text;

  for (const phrase of HEDGE_PHRASES) {
    result = result.replace(new RegExp(phrase, 'gi'), '');
  }

  for (const word of FILLER_WORDS) {
    result = result.replace(new RegExp(`\\b${word}\\b\\s*`, 'gi'), '');
  }

  return result.replace(/\s{2,}/g, ' ').trim();
}
```

- [ ] **Step 4: Run all rules tests to confirm they pass**

```bash
cd packages/core && npx jest tests/rules.test.ts
```

Expected: PASS — all tests passed.

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/rules/fillers.ts packages/core/tests/rules.test.ts
git commit -m "feat(core): add filler word and hedge phrase removal rules"
```

---

## Task 5: Pattern-Based Prompt Transformations

**Files:**
- Create: `packages/core/src/rules/patterns.ts`
- Modify: `packages/core/tests/rules.test.ts` (append new describe block)

- [ ] **Step 1: Append failing tests**

Add at the bottom of `packages/core/tests/rules.test.ts`:
```typescript
import { applyPatternRules } from '../src/rules/patterns';

describe('applyPatternRules', () => {
  test('rewrites "can you help me understand how to X"', () => {
    expect(applyPatternRules('can you help me understand how to reverse a string'))
      .toBe('How to reverse a string');
  });

  test('rewrites "can you explain X"', () => {
    expect(applyPatternRules('can you explain closures in JavaScript'))
      .toBe('Explain closures in JavaScript');
  });

  test('rewrites "I am trying to X"', () => {
    expect(applyPatternRules('I am trying to fix a memory leak'))
      .toBe('How to fix a memory leak');
  });

  test('rewrites "please help me X"', () => {
    expect(applyPatternRules('please help me debug this function'))
      .toBe('Help me debug this function');
  });

  test('returns unchanged text when no pattern matches', () => {
    const text = 'Write a binary search algorithm';
    expect(applyPatternRules(text)).toBe(text);
  });
});
```

- [ ] **Step 2: Run to confirm new tests fail**

```bash
cd packages/core && npx jest tests/rules.test.ts
```

Expected: FAIL on the new `applyPatternRules` tests only.

- [ ] **Step 3: Create src/rules/patterns.ts**

```typescript
interface PatternRule {
  pattern: RegExp;
  replacement: string;
}

const RULES: PatternRule[] = [
  {
    pattern: /^can you (?:help me )?(?:understand )?how to (.+)/i,
    replacement: 'How to $1',
  },
  {
    pattern: /^can you (?:help me )?(?:explain|describe) (.+)/i,
    replacement: 'Explain $1',
  },
  {
    pattern: /^I(?:'m| am) trying to (.+)/i,
    replacement: 'How to $1',
  },
  {
    pattern: /^I need to know how to (.+)/i,
    replacement: 'How to $1',
  },
  {
    pattern: /^please help me (?:to )?(.+)/i,
    replacement: 'Help me $1',
  },
  {
    pattern: /^can you help me (?:with )?(.+)/i,
    replacement: 'Help me $1',
  },
];

export function applyPatternRules(text: string): string {
  for (const { pattern, replacement } of RULES) {
    const transformed = text.replace(pattern, replacement);
    if (transformed !== text) return transformed;
  }
  return text;
}
```

- [ ] **Step 4: Run all rules tests**

```bash
cd packages/core && npx jest tests/rules.test.ts
```

Expected: PASS — all tests passed.

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/rules/patterns.ts packages/core/tests/rules.test.ts
git commit -m "feat(core): add pattern-based prompt transformation rules"
```

---

## Task 6: Code-Aware Mode (Preserve Code Blocks)

**Files:**
- Create: `packages/core/src/rules/code-aware.ts`
- Modify: `packages/core/tests/rules.test.ts` (append new describe block)

- [ ] **Step 1: Append failing tests**

Add at the bottom of `packages/core/tests/rules.test.ts`:
```typescript
import { splitCodeBlocks, applyToTextOnly } from '../src/rules/code-aware';

describe('splitCodeBlocks', () => {
  test('returns single text segment when no code blocks', () => {
    const segments = splitCodeBlocks('fix this bug');
    expect(segments).toEqual([{ text: 'fix this bug', isCode: false }]);
  });

  test('splits fenced code block from surrounding text', () => {
    const segments = splitCodeBlocks('explain this:\n```js\nconst x = 1;\n```\nplease');
    expect(segments.length).toBe(3);
    expect(segments[1].isCode).toBe(true);
    expect(segments[0].isCode).toBe(false);
  });

  test('splits inline code from surrounding text', () => {
    const segments = splitCodeBlocks('use `useEffect` to handle it');
    expect(segments.some(s => s.isCode)).toBe(true);
  });
});

describe('applyToTextOnly', () => {
  test('applies transform to non-code segments only', () => {
    const input = 'can you please explain:\n```js\nconst x = 1;\n```';
    const result = applyToTextOnly(input, s => s.replace(/can you please /gi, ''));
    expect(result).toContain('explain:');
    expect(result).toContain('const x = 1;');
  });

  test('preserves code block contents unchanged', () => {
    const code = '```\nbasically const x = 1;\n```';
    const result = applyToTextOnly(code, s => s.replace(/basically/gi, ''));
    expect(result).toContain('basically');
  });
});
```

- [ ] **Step 2: Run to confirm new tests fail**

```bash
cd packages/core && npx jest tests/rules.test.ts
```

Expected: FAIL on the new code-aware tests only.

- [ ] **Step 3: Create src/rules/code-aware.ts**

```typescript
export interface TextSegment {
  text: string;
  isCode: boolean;
}

export function splitCodeBlocks(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const codeBlockRegex = /```[\s\S]*?```|`[^`\n]+`/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), isCode: false });
    }
    segments.push({ text: match[0], isCode: true });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), isCode: false });
  }

  if (segments.length === 0) {
    segments.push({ text, isCode: false });
  }

  return segments;
}

export function applyToTextOnly(
  text: string,
  transform: (s: string) => string
): string {
  return splitCodeBlocks(text)
    .map(seg => (seg.isCode ? seg.text : transform(seg.text)))
    .join('');
}
```

- [ ] **Step 4: Run all rules tests**

```bash
cd packages/core && npx jest tests/rules.test.ts
```

Expected: PASS — all tests passed.

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/rules/code-aware.ts packages/core/tests/rules.test.ts
git commit -m "feat(core): add code-aware mode to preserve code blocks during compression"
```

---

## Task 7: Main compress() Function

**Files:**
- Create: `packages/core/src/compress.ts`
- Create: `packages/core/tests/compress.test.ts`

- [ ] **Step 1: Write failing integration tests**

`packages/core/tests/compress.test.ts`:
```typescript
import { compress } from '../src/compress';

test('returns original and compressed text', () => {
  const result = compress('can you please explain how closures work');
  expect(result.original).toBe('can you please explain how closures work');
  expect(result.compressed).not.toBe('');
});

test('compressed is shorter than or equal to original', () => {
  const result = compress('I need you to basically help me understand how to fix this bug in order to deploy');
  expect(result.compressedTokens).toBeLessThanOrEqual(result.originalTokens);
});

test('savedPercent is 0-100', () => {
  const result = compress('fix the bug');
  expect(result.savedPercent).toBeGreaterThanOrEqual(0);
  expect(result.savedPercent).toBeLessThanOrEqual(100);
});

test('verbose prompt compresses meaningfully', () => {
  const result = compress(
    'Can you please help me to understand how I should approach building a REST API in Node.js in order to serve JSON data?'
  );
  expect(result.savedPercent).toBeGreaterThan(10);
});

test('codeAware mode preserves code blocks', () => {
  const prompt = 'can you please explain this:\n```js\nbasically const x = 1;\n```';
  const result = compress(prompt, { codeAware: true });
  expect(result.compressed).toContain('basically const x = 1;');
});

test('codeAware:false compresses everything including code blocks', () => {
  const prompt = 'can you please explain this:\n```js\nbasically const x = 1;\n```';
  const result = compress(prompt, { codeAware: false });
  expect(result.compressed).not.toContain('can you please');
});
```

- [ ] **Step 2: Run to confirm they fail**

```bash
cd packages/core && npx jest tests/compress.test.ts
```

Expected: FAIL — `Cannot find module '../src/compress'`

- [ ] **Step 3: Create src/compress.ts**

```typescript
import { countTokens } from './tokenizer';
import { applyPhraseReplacements } from './rules/phrases';
import { removeFillerWords } from './rules/fillers';
import { applyPatternRules } from './rules/patterns';
import { applyToTextOnly } from './rules/code-aware';

export interface CompressOptions {
  codeAware?: boolean;
}

export interface CompressResult {
  original: string;
  compressed: string;
  originalTokens: number;
  compressedTokens: number;
  savedPercent: number;
}

function applyAllRules(text: string): string {
  let result = applyPatternRules(text);
  result = applyPhraseReplacements(result);
  result = removeFillerWords(result);
  return result.replace(/\s{2,}/g, ' ').trim();
}

export function compress(prompt: string, options: CompressOptions = {}): CompressResult {
  const { codeAware = false } = options;

  const compressed = codeAware
    ? applyToTextOnly(prompt, applyAllRules)
    : applyAllRules(prompt);

  const originalTokens = countTokens(prompt);
  const compressedTokens = countTokens(compressed);
  const savedPercent =
    originalTokens > 0
      ? Math.round(((originalTokens - compressedTokens) / originalTokens) * 100)
      : 0;

  return { original: prompt, compressed, originalTokens, compressedTokens, savedPercent };
}
```

- [ ] **Step 4: Run compress tests**

```bash
cd packages/core && npx jest tests/compress.test.ts
```

Expected: PASS — 6 tests passed.

- [ ] **Step 5: Run all tests to confirm nothing broke**

```bash
cd packages/core && npx jest
```

Expected: PASS — all tests passed.

- [ ] **Step 6: Commit**

```bash
git add packages/core/src/compress.ts packages/core/tests/compress.test.ts
git commit -m "feat(core): add main compress() function integrating all rule engines"
```

---

## Task 8: BYOK AI Client (Pro Tier)

**Files:**
- Create: `packages/core/src/ai-client.ts`

> No unit tests for this module — it makes live HTTP calls. Integration is tested end-to-end in Plan 2 (browser extension).

- [ ] **Step 1: Create src/ai-client.ts**

```typescript
export type AIProvider = 'anthropic' | 'openai';

export interface AIClientConfig {
  provider: AIProvider;
  apiKey: string;
  model?: string;
}

export interface AIEnhanceResult {
  tokenOptimized: string;
  betterEnglish: string;
}

const SYSTEM_PROMPT = `You are a prompt optimizer. Given a user's AI prompt, return a JSON object with exactly two fields:
- "tokenOptimized": a shorter version with the same meaning, using as few tokens as possible
- "betterEnglish": a clearer, more precise version in natural English

Return ONLY valid JSON. No explanation, no markdown, no code fences.`;

export async function aiEnhancePrompt(
  prompt: string,
  config: AIClientConfig
): Promise<AIEnhanceResult> {
  if (config.provider === 'anthropic') {
    return callAnthropic(prompt, config);
  }
  return callOpenAI(prompt, config);
}

async function callAnthropic(prompt: string, config: AIClientConfig): Promise<AIEnhanceResult> {
  const model = config.model ?? 'claude-haiku-4-5-20251001';
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic API error: ${res.status}`);
  const data = await res.json();
  return JSON.parse(data.content[0].text) as AIEnhanceResult;
}

async function callOpenAI(prompt: string, config: AIClientConfig): Promise<AIEnhanceResult> {
  const model = config.model ?? 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      max_tokens: 512,
    }),
  });
  if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`);
  const data = await res.json();
  return JSON.parse(data.choices[0].message.content) as AIEnhanceResult;
}
```

- [ ] **Step 2: Commit**

```bash
git add packages/core/src/ai-client.ts
git commit -m "feat(core): add BYOK AI client for Anthropic and OpenAI pro-tier enhancement"
```

---

## Task 9: Public API + Build Verification

**Files:**
- Create: `packages/core/src/index.ts`

- [ ] **Step 1: Create src/index.ts**

```typescript
export { compress } from './compress';
export type { CompressOptions, CompressResult } from './compress';
export { countTokens, estimateCost } from './tokenizer';
export type { SupportedModel } from './tokenizer';
export { aiEnhancePrompt } from './ai-client';
export type { AIClientConfig, AIEnhanceResult, AIProvider } from './ai-client';
```

- [ ] **Step 2: Run full test suite**

```bash
cd packages/core && npx jest
```

Expected: PASS — all tests passed, 0 failures.

- [ ] **Step 3: Build the package**

```bash
cd packages/core && npm run build
```

Expected: `dist/` directory created with `.js`, `.d.ts`, and `.js.map` files.

- [ ] **Step 4: Verify dist exports**

```bash
node -e "const core = require('./packages/core/dist/index.js'); console.log(Object.keys(core))"
```

Expected output:
```
[ 'compress', 'countTokens', 'estimateCost', 'aiEnhancePrompt' ]
```

- [ ] **Step 5: Final commit**

```bash
git add packages/core/src/index.ts packages/core/dist/
git commit -m "feat(core): export public API and ship built dist"
```

---

## Final File Tree After Plan 1

```
promptlite/
├── package.json
└── packages/
    └── core/
        ├── package.json
        ├── tsconfig.json
        ├── jest.config.js
        ├── dist/               ← built output
        ├── src/
        │   ├── index.ts
        │   ├── compress.ts
        │   ├── tokenizer.ts
        │   ├── ai-client.ts
        │   └── rules/
        │       ├── phrases.ts
        │       ├── fillers.ts
        │       ├── patterns.ts
        │       └── code-aware.ts
        └── tests/
            ├── tokenizer.test.ts
            ├── rules.test.ts
            └── compress.test.ts
```

**Next:** Plan 2 — Browser Extension (imports `@promptlite/core`, injects suggestion UI into ChatGPT, Claude, Gemini, and all other supported platforms via Manifest V3 content scripts).
