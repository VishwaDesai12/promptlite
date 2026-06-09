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
