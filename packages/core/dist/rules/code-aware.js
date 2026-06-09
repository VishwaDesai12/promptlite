"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.splitCodeBlocks = splitCodeBlocks;
exports.applyToTextOnly = applyToTextOnly;
function splitCodeBlocks(text) {
    const segments = [];
    const codeBlockRegex = /```[\s\S]*?```|`[^`\n]+`/g;
    let lastIndex = 0;
    let match;
    while ((match = codeBlockRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            segments.push({ text: text.slice(lastIndex, match.index), isCode: false });
        }
        segments.push({ text: match[0], isCode: true });
        lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) {
        segments.push({ text: text.slice(lastIndex), isCode: false });
    }
    if (segments.length === 0) {
        segments.push({ text, isCode: false });
    }
    return segments;
}
function applyToTextOnly(text, transform) {
    return splitCodeBlocks(text)
        .map(seg => (seg.isCode ? seg.text : transform(seg.text)))
        .join('');
}
//# sourceMappingURL=code-aware.js.map