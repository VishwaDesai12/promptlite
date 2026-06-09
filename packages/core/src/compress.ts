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
  // Greeting/filler stripping must run BEFORE pattern rules so that
  // "hey can you tell me about X" becomes "can you tell me about X"
  // and then the ^-anchored pattern can match correctly.
  let result = removeFillerWords(text);
  result = applyPatternRules(result);
  result = applyPhraseReplacements(result);
  result = removeFillerWords(result); // second pass cleans up anything phrases introduced
  // Clean up punctuation artifacts left by phrase removal e.g. " . the" or " , "
  result = result.replace(/\s+[.,]\s+([a-z])/g, ' $1');
  result = result.replace(/\s+[.,](\s*)$/g, '');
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
