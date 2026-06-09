"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeFillerWords = removeFillerWords;
const FILLER_WORDS = [
    'basically', 'essentially', 'actually', 'really', 'very',
    'quite', 'rather', 'somewhat', 'honestly', 'literally',
    'obviously', 'clearly', 'certainly', 'simply', 'just',
];
const HEDGE_PHRASES = [
    'I think,?\\s*',
    'I believe,?\\s*',
    'I feel,?\\s*',
    'I guess,?\\s*',
    'I suppose,?\\s*',
    'in my opinion,?\\s*',
    'it seems like,?\\s*',
    'it appears that,?\\s*',
];
// Leading greetings that add zero meaning to a prompt
const GREETING_PREFIX = /^(hey there|hi there|hello there|hey|hi|hello|good morning|good evening|good afternoon)[,!.\s]*/i;
function removeFillerWords(text) {
    let result = text;
    // Strip leading greeting
    result = result.replace(GREETING_PREFIX, '');
    for (const phrase of HEDGE_PHRASES) {
        result = result.replace(new RegExp(phrase, 'gi'), '');
    }
    for (const word of FILLER_WORDS) {
        result = result.replace(new RegExp(`\\b${word}\\b\\s*`, 'gi'), '');
    }
    // Remove consecutive duplicate words e.g. "about about" → "about"
    result = result.replace(/\b(\w+)\s+\1\b/gi, '$1');
    return result.replace(/\s{2,}/g, ' ').trim();
}
//# sourceMappingURL=fillers.js.map