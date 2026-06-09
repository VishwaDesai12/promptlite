import { optimizePrompt } from '../src/compressor';

test('compresses verbose developer prompt', () => {
  const result = optimizePrompt(
    'Can you please help me understand how I should fix this memory leak in my Node.js application?'
  );
  expect(result.compressedTokens).toBeLessThan(result.originalTokens);
  expect(result.savedPercent).toBeGreaterThan(0);
});

test('preserves code blocks — does not compress code', () => {
  const result = optimizePrompt(
    'Can you please explain what this does:\n```js\nbasically const x = require("fs");\n```'
  );
  expect(result.compressed).toContain('basically const x');
});

test('compresses natural language around code blocks', () => {
  const result = optimizePrompt(
    'Can you please explain what this does:\n```js\nconst x = 1;\n```'
  );
  expect(result.compressed).not.toContain('Can you please');
});

test('returns original unchanged when no savings', () => {
  const result = optimizePrompt('Fix bug');
  expect(result.compressed).toBe('Fix bug');
  expect(result.savedPercent).toBe(0);
});
