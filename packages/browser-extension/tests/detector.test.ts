import { getInputSelector, getPlatformName } from '../src/content/detector';

test('returns first chatgpt selector for chatgpt.com', () => {
  expect(getInputSelector('chatgpt.com')).toBe('#prompt-textarea div[contenteditable]');
});

test('returns first claude selector for claude.ai', () => {
  expect(getInputSelector('claude.ai')).toBe('.ProseMirror[contenteditable]');
});

test('returns first gemini selector for gemini.google.com', () => {
  expect(getInputSelector('gemini.google.com')).toBe('rich-textarea div[contenteditable]');
});

test('returns fallback textarea for unknown host', () => {
  expect(getInputSelector('unknown-ai-tool.com')).toBe('textarea');
});

test('getPlatformName returns friendly name for claude', () => {
  expect(getPlatformName('claude.ai')).toBe('Claude');
});

test('getPlatformName returns fallback for unknown host', () => {
  expect(getPlatformName('unknown.com')).toBe('AI Tool');
});
