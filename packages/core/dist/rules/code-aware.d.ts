export interface TextSegment {
    text: string;
    isCode: boolean;
}
export declare function splitCodeBlocks(text: string): TextSegment[];
export declare function applyToTextOnly(text: string, transform: (s: string) => string): string;
//# sourceMappingURL=code-aware.d.ts.map