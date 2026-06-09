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
export declare function compress(prompt: string, options?: CompressOptions): CompressResult;
//# sourceMappingURL=compress.d.ts.map