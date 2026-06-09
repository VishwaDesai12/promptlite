export type SupportedModel = 'gpt-4o' | 'gpt-4o-mini' | 'claude-3-5-sonnet' | 'claude-haiku';
export declare function countTokens(text: string): number;
export declare function estimateCost(tokens: number, model: SupportedModel): number;
//# sourceMappingURL=tokenizer.d.ts.map