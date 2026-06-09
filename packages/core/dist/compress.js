"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.compress = compress;
const tokenizer_1 = require("./tokenizer");
const phrases_1 = require("./rules/phrases");
const fillers_1 = require("./rules/fillers");
const patterns_1 = require("./rules/patterns");
const code_aware_1 = require("./rules/code-aware");
function applyAllRules(text) {
    // Greeting/filler stripping must run BEFORE pattern rules so that
    // "hey can you tell me about X" becomes "can you tell me about X"
    // and then the ^-anchored pattern can match correctly.
    let result = (0, fillers_1.removeFillerWords)(text);
    result = (0, patterns_1.applyPatternRules)(result);
    result = (0, phrases_1.applyPhraseReplacements)(result);
    result = (0, fillers_1.removeFillerWords)(result); // second pass cleans up anything phrases introduced
    // Clean up punctuation artifacts left by phrase removal e.g. " . the" or " , "
    result = result.replace(/\s+[.,]\s+([a-z])/g, ' $1');
    result = result.replace(/\s+[.,](\s*)$/g, '');
    return result.replace(/\s{2,}/g, ' ').trim();
}
function compress(prompt, options = {}) {
    const { codeAware = false } = options;
    const compressed = codeAware
        ? (0, code_aware_1.applyToTextOnly)(prompt, applyAllRules)
        : applyAllRules(prompt);
    const originalTokens = (0, tokenizer_1.countTokens)(prompt);
    const compressedTokens = (0, tokenizer_1.countTokens)(compressed);
    const savedPercent = originalTokens > 0
        ? Math.round(((originalTokens - compressedTokens) / originalTokens) * 100)
        : 0;
    return { original: prompt, compressed, originalTokens, compressedTokens, savedPercent };
}
//# sourceMappingURL=compress.js.map