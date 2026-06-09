import { compress } from '@promptlite/core';
import type { CompressResult } from '@promptlite/core';

export function optimizePrompt(prompt: string): CompressResult {
  return compress(prompt, { codeAware: true });
}
