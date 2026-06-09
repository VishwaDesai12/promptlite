"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.countTokens = countTokens;
exports.estimateCost = estimateCost;
const gpt_tokenizer_1 = require("gpt-tokenizer");
const COST_PER_TOKEN = {
    'gpt-4o': 2.50 / 1000000,
    'gpt-4o-mini': 0.15 / 1000000,
    'claude-3-5-sonnet': 3.00 / 1000000,
    'claude-haiku': 0.25 / 1000000,
};
function countTokens(text) {
    if (!text)
        return 0;
    return (0, gpt_tokenizer_1.encode)(text).length;
}
function estimateCost(tokens, model) {
    return tokens * COST_PER_TOKEN[model];
}
//# sourceMappingURL=tokenizer.js.map