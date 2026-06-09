interface PlatformConfig {
  name: string;
  selectors: string[];
}

const PLATFORMS: Record<string, PlatformConfig> = {
  'chatgpt.com': {
    name: 'ChatGPT',
    selectors: [
      '#prompt-textarea div[contenteditable]',
      '#prompt-textarea',
      'div[contenteditable][data-placeholder]',
      'div[contenteditable]',
    ],
  },
  'claude.ai': {
    name: 'Claude',
    // ProseMirror uses contenteditable without explicit ="true" in some builds
    selectors: [
      '.ProseMirror[contenteditable]',
      '.ProseMirror',
      'div[contenteditable][class*="ProseMirror"]',
      '[contenteditable]',
    ],
  },
  'gemini.google.com': {
    name: 'Gemini',
    // Gemini moved away from Quill to a native rich-textarea component
    selectors: [
      'rich-textarea div[contenteditable]',
      'rich-textarea [contenteditable]',
      '.ql-editor[contenteditable]',
      'textarea',
      '[contenteditable]',
    ],
  },
  'perplexity.ai': {
    name: 'Perplexity',
    selectors: [
      'textarea[placeholder]',
      'textarea',
      '[contenteditable]',
    ],
  },
  'grok.x.ai': {
    name: 'Grok',
    selectors: ['textarea', '[contenteditable]'],
  },
  'copilot.microsoft.com': {
    name: 'Copilot',
    selectors: ['#userInput', 'textarea', '[contenteditable]'],
  },
  'meta.ai': {
    name: 'Meta AI',
    selectors: ['[contenteditable]', 'textarea'],
  },
  'poe.com': {
    name: 'Poe',
    selectors: ['[contenteditable]', 'textarea'],
  },
  'huggingface.co': {
    name: 'HuggingChat',
    selectors: ['[contenteditable]', 'textarea'],
  },
};

const FALLBACK_SELECTORS = ['textarea', '[contenteditable]'];

export function findInputElement(hostname: string): HTMLElement | null {
  const selectors = PLATFORMS[hostname]?.selectors ?? FALLBACK_SELECTORS;
  for (const sel of selectors) {
    const el = document.querySelector<HTMLElement>(sel);
    if (el && isVisible(el)) return el;
  }
  return null;
}

function isVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function watchForInputElement(
  hostname: string,
  callback: (el: HTMLElement) => void
): void {
  const el = findInputElement(hostname);
  if (el) { callback(el); return; }

  const observer = new MutationObserver(() => {
    const found = findInputElement(hostname);
    if (found) {
      observer.disconnect();
      callback(found);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

export function getPlatformName(hostname: string): string {
  return PLATFORMS[hostname]?.name ?? 'AI Tool';
}

export function getInputSelector(hostname: string): string {
  return PLATFORMS[hostname]?.selectors[0] ?? 'textarea';
}
