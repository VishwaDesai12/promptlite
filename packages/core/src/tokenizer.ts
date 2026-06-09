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
