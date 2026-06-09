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

test('estimateCost returns positive number for gpt-4o', () => {
  expect(estimateCost(1000, 'gpt-4o')).toBeCloseTo(0.0025, 5);
});

test('estimateCost returns positive number for gpt-4o-mini', () => {
  expect(estimateCost(1000, 'gpt-4o-mini')).toBeCloseTo(0.00015, 6);
});

test('estimateCost returns 0 for 0 tokens', () => {
  expect(estimateCost(0, 'gpt-4o')).toBe(0);
});
