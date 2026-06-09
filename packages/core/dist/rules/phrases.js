"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyPhraseReplacements = applyPhraseReplacements;
const PHRASE_MAP = [
    // Verbose story/detail markers — the content is already implied by the topic
    ['the whole story about', ''],
    ['the complete story about', ''],
    ['the full story about', ''],
    ['the entire story about', ''],
    ['the whole story of', ''],
    ['the complete story of', ''],
    ['the full story of', ''],
    ['in great detail', ''],
    ['in full detail', ''],
    ['in detail', ''],
    ['from start to finish', ''],
    ['from beginning to end', ''],
    ['everything about', 'about'],
    ['all about', 'about'],
    // Transformation/evolution phrases
    ['how they transformed from', 'their evolution from'],
    ['how it transformed from', 'its evolution from'],
    ['how they evolved from', 'their evolution from'],
    ['how it evolved from', 'its evolution from'],
    ['the way they transformed', 'their transformation'],
    // Redundant conjunctions
    ['and also provide', 'and provide'],
    ['and also give', 'and give'],
    ['and also', 'and'],
    ['as well as also', 'and'],
    ['as well as', 'and'],
    // Other verbosity
    ['which has been since', 'since'],
    ['that has been', 'that was'],
    ['i need to know about', 'what is'],
    ['could you please', ''],
    ['would you please', ''],
    ['is it possible to', 'can you'],
    ['what is the best way to', 'best way to'],
    ['how do i go about', 'how to'],
    ['in order to', 'to'],
    ['due to the fact that', 'because'],
    ['at this point in time', 'now'],
    ['in the event that', 'if'],
    ['with regard to', 'about'],
    ['on the other hand', 'however'],
    ['for the purpose of', 'to'],
    ['in spite of the fact that', 'although'],
    ['it is important to note that', 'note:'],
    ['please note that', 'note:'],
    ['as a result of', 'because'],
    ['in addition to', 'also'],
    ['a large number of', 'many'],
    ['a majority of', 'most'],
    ['at the present time', 'now'],
    ['in the near future', 'soon'],
    ['in terms of', 'for'],
    ['as per', 'per'],
    ['utilize', 'use'],
    ['I would like to', 'I want to'],
    ['I was wondering if', 'Can'],
    ['would you be able to', 'can you'],
    ['could you please', ''],
    ['can you please', ''],
    ['I need you to', ''],
    ['I want you to', ''],
    ['make sure to', ''],
    ['feel free to', ''],
    ['let me know if you have any questions', ''],
    ['let me know if you need anything else', ''],
    ['please let me know', ''],
    ['thank you in advance', ''],
    ['thank you', ''],
    ['thanks', ''],
];
function applyPhraseReplacements(text) {
    let result = text;
    for (const [from, to] of PHRASE_MAP) {
        result = result.replace(new RegExp(from, 'gi'), to);
    }
    return result.replace(/\s{2,}/g, ' ').trim();
}
//# sourceMappingURL=phrases.js.map