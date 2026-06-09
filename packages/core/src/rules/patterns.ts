interface PatternRule {
  pattern: RegExp;
  replacement: string | ((match: string) => string);
}

const RULES: PatternRule[] = [
  {
    pattern: /^can you (?:help me )?(?:understand )?how to (.+)/i,
    replacement: 'How to $1',
  },
  {
    pattern: /^can you (?:help me )?(?:explain|describe) (.+)/i,
    replacement: 'Explain $1',
  },
  {
    pattern: /^I(?:'m| am) trying to (.+)/i,
    replacement: 'How to $1',
  },
  {
    pattern: /^I need to know (?:about |how to )?(.+)/i,
    replacement: 'What is $1',
  },
  {
    pattern: /^I (?:want|need) (?:to )?(?:know|find out|learn) (?:about )?(.+)/i,
    replacement: 'Tell me about $1',
  },
  {
    pattern: /^(?:can you |could you )?(?:tell me|give me)(?: some)? (?:information|info|details) (?:about |on )?(.+)/i,
    replacement: 'Tell me about $1',
  },
  {
    pattern: /^(?:can you |could you )?(?:show|give) me (?:an? )?(?:example|demo) (?:of )?(.+)/i,
    replacement: 'Example of $1',
  },
  {
    // only compress "can you write me a X" — not plain "Write X" (already concise)
    pattern: /^can you write (?:me )?(?:a |an )?(.+)/i,
    replacement: 'Write $1',
  },
  {
    pattern: /^please help me (?:to )?(.+)/i,
    replacement: 'Help me $1',
  },
  {
    pattern: /^can you help me (?:with )?(.+)/i,
    replacement: 'Help me $1',
  },
  {
    pattern: /^can you tell me (?:about |more about )?(.+)/i,
    replacement: 'Tell me about $1',
  },
  {
    pattern: /^(?:do you know |could you tell me )?(?:what|where|when|why|how|who) (?:is|are|was|were|does|do|did|has|have|had|can|could|would|should|will) (.+)/i,
    replacement: (match: string) => match.replace(/^(?:do you know |could you tell me )/i, ''),
  },
];

export function applyPatternRules(text: string): string {
  for (const { pattern, replacement } of RULES) {
    const transformed = text.replace(pattern, replacement as string);
    if (transformed !== text) return transformed;
  }
  return text;
}
