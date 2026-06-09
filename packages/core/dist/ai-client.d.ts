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
export declare function aiEnhancePrompt(prompt: string, config: AIClientConfig): Promise<AIEnhanceResult>;
//# sourceMappingURL=ai-client.d.ts.map