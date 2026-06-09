import { applyPhraseReplacements } from '../src/rules/phrases';
import { removeFillerWords } from '../src/rules/fillers';
import { applyPatternRules } from '../src/rules/patterns';
import { splitCodeBlocks, applyToTextOnly } from '../src/rules/code-aware';

describe('applyPhraseReplacements', () => {
  test('replaces "in order to" with "to"', () => {
    expect(applyPhraseReplacements('in order to fix this')).toBe('to fix this');
  });

  test('replaces "can you please" with empty', () => {
    expect(applyPhraseReplacements('can you please explain recursion')).toBe('explain recursion');
  });

  test('replaces "I need you to" with empty', () => {
    expect(applyPhraseReplacements('I need you to write a function')).toBe('write a function');
  });

  test('replaces "utilize" with "use"', () => {
    expect(applyPhraseReplacements('utilize this method')).toBe('use this method');
  });

  test('is case-insensitive', () => {
    expect(applyPhraseReplacements('In Order To succeed')).toBe('to succeed');
  });

  test('does not double-space after removal', () => {
    const result = applyPhraseReplacements('can you please help');
    expect(result).not.toContain('  ');
  });
});

describe('removeFillerWords', () => {
  test('removes "basically" from text', () => {
    expect(removeFillerWords('basically fix the bug')).toBe('fix the bug');
  });

  test('removes "I think" hedge phrase', () => {
    expect(removeFillerWords('I think this should work')).toBe('this should work');
  });

  test('removes "actually" from middle of sentence', () => {
    expect(removeFillerWords('this is actually broken')).toBe('this is broken');
  });

  test('removes "just" standalone', () => {
    expect(removeFillerWords('just do it simply')).toBe('do it');
  });
});

describe('applyPatternRules', () => {
  test('rewrites "can you help me understand how to X"', () => {
    expect(applyPatternRules('can you help me understand how to reverse a string'))
      .toBe('How to reverse a string');
  });

  test('rewrites "can you explain X"', () => {
    expect(applyPatternRules('can you explain closures in JavaScript'))
      .toBe('Explain closures in JavaScript');
  });

  test('rewrites "I am trying to X"', () => {
    expect(applyPatternRules('I am trying to fix a memory leak'))
      .toBe('How to fix a memory leak');
  });

  test('rewrites "please help me X"', () => {
    expect(applyPatternRules('please help me debug this function'))
      .toBe('Help me debug this function');
  });

  test('returns unchanged text when no pattern matches', () => {
    const text = 'Write a binary search algorithm';
    expect(applyPatternRules(text)).toBe(text);
  });
});

describe('splitCodeBlocks', () => {
  test('returns single text segment when no code blocks', () => {
    const segments = splitCodeBlocks('fix this bug');
    expect(segments).toEqual([{ text: 'fix this bug', isCode: false }]);
  });

  test('splits fenced code block from surrounding text', () => {
    const segments = splitCodeBlocks('explain this:\n```js\nconst x = 1;\n```\nplease');
    expect(segments.length).toBe(3);
    expect(segments[1].isCode).toBe(true);
    expect(segments[0].isCode).toBe(false);
  });

  test('splits inline code from surrounding text', () => {
    const segments = splitCodeBlocks('use `useEffect` to handle it');
    expect(segments.some(s => s.isCode)).toBe(true);
  });
});

describe('applyToTextOnly', () => {
  test('applies transform to non-code segments only', () => {
    const input = 'can you please explain:\n```js\nconst x = 1;\n```';
    const result = applyToTextOnly(input, s => s.replace(/can you please /gi, ''));
    expect(result).toContain('explain:');
    expect(result).toContain('const x = 1;');
  });

  test('preserves code block contents unchanged', () => {
    const code = '```\nbasically const x = 1;\n```';
    const result = applyToTextOnly(code, s => s.replace(/basically/gi, ''));
    expect(result).toContain('basically');
  });
});
