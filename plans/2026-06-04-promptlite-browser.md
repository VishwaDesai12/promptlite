# PromptLite Browser Extension — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Manifest V3 Chrome/Firefox/Edge extension that injects a non-intrusive suggestion panel beside any AI platform's input box, showing token-optimized and better-English versions of the user's prompt in real time.

**Architecture:** Content scripts per platform (ChatGPT, Claude, Gemini, Perplexity, etc.) plus a generic textarea fallback. A shared UI module renders the suggestion panel. Background service worker handles BYOK API calls (since fetch to external APIs requires service worker context in MV3). Settings stored in `chrome.storage.local`.

**Tech Stack:** TypeScript, Preact (2KB UI library — ideal for extensions), `@promptlite/core` (Plan 1), Webpack (bundle), Manifest V3

---

## File Map

| File | Responsibility |
|---|---|
| `packages/browser-extension/manifest.json` | MV3 extension manifest |
| `packages/browser-extension/package.json` | Dependencies + build scripts |
| `packages/browser-extension/webpack.config.js` | Bundle config |
| `packages/browser-extension/src/background.ts` | Service worker — BYOK API relay |
| `packages/browser-extension/src/content/detector.ts` | Detects AI platform, returns input selector |
| `packages/browser-extension/src/content/observer.ts` | MutationObserver watching input for text changes |
| `packages/browser-extension/src/content/injector.ts` | Injects suggestion panel DOM beside input |
| `packages/browser-extension/src/ui/SuggestionPanel.tsx` | Preact component — shows suggestions + click-to-apply |
| `packages/browser-extension/src/ui/styles.ts` | Injected CSS-in-JS styles |
| `packages/browser-extension/src/settings/storage.ts` | Read/write BYOK key + prefs from chrome.storage |
| `packages/browser-extension/src/popup/Popup.tsx` | Extension popup — BYOK key entry + toggle |
| `packages/browser-extension/tests/detector.test.ts` | Platform detector tests |
| `packages/browser-extension/tests/observer.test.ts` | Observer debounce tests |

---

## Platform Selectors Reference

Each AI platform uses a different textarea selector. This is the lookup table used by `detector.ts`:

| Platform | Hostname | Input selector |
|---|---|---|
| ChatGPT | `chatgpt.com` | `#prompt-textarea` |
| Claude | `claude.ai` | `[contenteditable="true"].ProseMirror` |
| Gemini | `gemini.google.com` | `.ql-editor[contenteditable="true"]` |
| Perplexity | `perplexity.ai` | `textarea[placeholder]` |
| Grok | `grok.x.ai` | `textarea` |
| Microsoft Copilot | `copilot.microsoft.com` | `#userInput` |
| Meta AI | `meta.ai` | `[contenteditable="true"]` |
| Poe | `poe.com` | `[contenteditable="true"]` |
| HuggingChat | `huggingface.co` | `[contenteditable="true"]` |
| **Fallback** | any | first visible `textarea` on page |

---

## Task 1: Extension Package Setup

**Files:**
- Create: `packages/browser-extension/package.json`
- Create: `packages/browser-extension/tsconfig.json`
- Create: `packages/browser-extension/webpack.config.js`
- Create: `packages/browser-extension/manifest.json`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "@promptlite/browser-extension",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "build": "webpack --mode production",
    "dev": "webpack --mode development --watch",
    "test": "jest"
  },
  "dependencies": {
    "@promptlite/core": "*",
    "preact": "^10.19.0"
  },
  "devDependencies": {
    "@types/chrome": "^0.0.268",
    "@types/jest": "^29.5.0",
    "copy-webpack-plugin": "^12.0.0",
    "jest": "^29.5.0",
    "jest-environment-jsdom": "^29.5.0",
    "ts-jest": "^29.1.0",
    "ts-loader": "^9.5.0",
    "typescript": "^5.0.0",
    "webpack": "^5.90.0",
    "webpack-cli": "^5.1.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2020", "DOM"],
    "jsx": "react-jsx",
    "jsxImportSource": "preact",
    "strict": true,
    "esModuleInterop": true,
    "outDir": "./dist"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 3: Create webpack.config.js**

```js
const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');

module.exports = {
  entry: {
    background: './src/background.ts',
    content: './src/content/injector.ts',
    popup: './src/popup/index.tsx',
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].js',
    clean: true,
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js'],
    alias: { react: 'preact/compat', 'react-dom': 'preact/compat' },
  },
  module: {
    rules: [{ test: /\.tsx?$/, use: 'ts-loader', exclude: /node_modules/ }],
  },
  plugins: [
    new CopyPlugin({
      patterns: [
        { from: 'manifest.json', to: '.' },
        { from: 'src/popup/popup.html', to: '.' },
      ],
    }),
  ],
};
```

- [ ] **Step 4: Create manifest.json**

```json
{
  "manifest_version": 3,
  "name": "PromptLite",
  "version": "0.1.0",
  "description": "Save AI credits automatically. Compresses your prompts before you send them.",
  "permissions": ["storage", "activeTab"],
  "host_permissions": [
    "https://chatgpt.com/*",
    "https://claude.ai/*",
    "https://gemini.google.com/*",
    "https://perplexity.ai/*",
    "https://grok.x.ai/*",
    "https://copilot.microsoft.com/*",
    "https://meta.ai/*",
    "https://poe.com/*",
    "https://huggingface.co/*"
  ],
  "background": { "service_worker": "background.js" },
  "content_scripts": [
    {
      "matches": [
        "https://chatgpt.com/*",
        "https://claude.ai/*",
        "https://gemini.google.com/*",
        "https://perplexity.ai/*",
        "https://grok.x.ai/*",
        "https://copilot.microsoft.com/*",
        "https://meta.ai/*",
        "https://poe.com/*",
        "https://huggingface.co/*"
      ],
      "js": ["content.js"],
      "run_at": "document_idle"
    }
  ],
  "action": {
    "default_popup": "popup.html",
    "default_title": "PromptLite"
  }
}
```

- [ ] **Step 5: Install dependencies**

```bash
cd packages/browser-extension && npm install
```

- [ ] **Step 6: Commit**

```bash
git add packages/browser-extension/
git commit -m "chore(browser): scaffold browser extension package with MV3 manifest"
```

---

## Task 2: Platform Detector

**Files:**
- Create: `packages/browser-extension/src/content/detector.ts`
- Create: `packages/browser-extension/tests/detector.test.ts`

- [ ] **Step 1: Write failing tests**

`packages/browser-extension/tests/detector.test.ts`:
```typescript
import { getInputSelector, getPlatformName } from '../src/content/detector';

test('returns chatgpt selector for chatgpt.com', () => {
  expect(getInputSelector('chatgpt.com')).toBe('#prompt-textarea');
});

test('returns claude selector for claude.ai', () => {
  expect(getInputSelector('claude.ai')).toBe('[contenteditable="true"].ProseMirror');
});

test('returns gemini selector for gemini.google.com', () => {
  expect(getInputSelector('gemini.google.com')).toBe('.ql-editor[contenteditable="true"]');
});

test('returns fallback textarea for unknown host', () => {
  expect(getInputSelector('unknown-ai-tool.com')).toBe('textarea');
});

test('getPlatformName returns friendly name', () => {
  expect(getPlatformName('claude.ai')).toBe('Claude');
  expect(getPlatformName('unknown.com')).toBe('AI Tool');
});
```

- [ ] **Step 2: Run to confirm they fail**

```bash
cd packages/browser-extension && npx jest tests/detector.test.ts
```

Expected: FAIL — `Cannot find module '../src/content/detector'`

- [ ] **Step 3: Create src/content/detector.ts**

```typescript
interface PlatformConfig {
  name: string;
  selector: string;
}

const PLATFORMS: Record<string, PlatformConfig> = {
  'chatgpt.com': { name: 'ChatGPT', selector: '#prompt-textarea' },
  'claude.ai': { name: 'Claude', selector: '[contenteditable="true"].ProseMirror' },
  'gemini.google.com': { name: 'Gemini', selector: '.ql-editor[contenteditable="true"]' },
  'perplexity.ai': { name: 'Perplexity', selector: 'textarea[placeholder]' },
  'grok.x.ai': { name: 'Grok', selector: 'textarea' },
  'copilot.microsoft.com': { name: 'Copilot', selector: '#userInput' },
  'meta.ai': { name: 'Meta AI', selector: '[contenteditable="true"]' },
  'poe.com': { name: 'Poe', selector: '[contenteditable="true"]' },
  'huggingface.co': { name: 'HuggingChat', selector: '[contenteditable="true"]' },
};

export function getInputSelector(hostname: string): string {
  return PLATFORMS[hostname]?.selector ?? 'textarea';
}

export function getPlatformName(hostname: string): string {
  return PLATFORMS[hostname]?.name ?? 'AI Tool';
}
```

- [ ] **Step 4: Run tests**

```bash
cd packages/browser-extension && npx jest tests/detector.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/browser-extension/src/content/detector.ts packages/browser-extension/tests/detector.test.ts
git commit -m "feat(browser): add platform detector for all supported AI sites"
```

---

## Task 3: Input Observer (Debounced)

**Files:**
- Create: `packages/browser-extension/src/content/observer.ts`
- Create: `packages/browser-extension/tests/observer.test.ts`

- [ ] **Step 1: Write failing tests**

`packages/browser-extension/tests/observer.test.ts`:
```typescript
/**
 * @jest-environment jsdom
 */
import { watchInput } from '../src/content/observer';

jest.useFakeTimers();

test('calls callback with input text after debounce delay', () => {
  const el = document.createElement('textarea');
  document.body.appendChild(el);
  const cb = jest.fn();

  watchInput(el, cb, 400);
  el.value = 'hello world';
  el.dispatchEvent(new Event('input'));

  expect(cb).not.toHaveBeenCalled();
  jest.advanceTimersByTime(400);
  expect(cb).toHaveBeenCalledWith('hello world');
});

test('debounces rapid input — only calls once', () => {
  const el = document.createElement('textarea');
  document.body.appendChild(el);
  const cb = jest.fn();

  watchInput(el, cb, 400);
  el.value = 'a';
  el.dispatchEvent(new Event('input'));
  jest.advanceTimersByTime(100);
  el.value = 'ab';
  el.dispatchEvent(new Event('input'));
  jest.advanceTimersByTime(400);

  expect(cb).toHaveBeenCalledTimes(1);
  expect(cb).toHaveBeenCalledWith('ab');
});

test('does not call callback for empty input', () => {
  const el = document.createElement('textarea');
  document.body.appendChild(el);
  const cb = jest.fn();

  watchInput(el, cb, 400);
  el.value = '';
  el.dispatchEvent(new Event('input'));
  jest.advanceTimersByTime(400);

  expect(cb).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run to confirm they fail**

```bash
cd packages/browser-extension && npx jest tests/observer.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Create src/content/observer.ts**

```typescript
export type InputCallback = (text: string) => void;

export function watchInput(
  el: HTMLElement,
  callback: InputCallback,
  debounceMs = 400
): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;

  function onInput() {
    const text =
      el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement
        ? el.value
        : el.textContent ?? '';

    if (timer) clearTimeout(timer);
    if (!text.trim()) return;

    timer = setTimeout(() => callback(text.trim()), debounceMs);
  }

  el.addEventListener('input', onInput);
  return () => {
    el.removeEventListener('input', onInput);
    if (timer) clearTimeout(timer);
  };
}
```

- [ ] **Step 4: Run tests**

```bash
cd packages/browser-extension && npx jest tests/observer.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/browser-extension/src/content/observer.ts packages/browser-extension/tests/observer.test.ts
git commit -m "feat(browser): add debounced input observer for prompt detection"
```

---

## Task 4: Suggestion Panel UI (Preact)

**Files:**
- Create: `packages/browser-extension/src/ui/styles.ts`
- Create: `packages/browser-extension/src/ui/SuggestionPanel.tsx`

No unit tests — UI is verified manually in the browser (see Task 7).

- [ ] **Step 1: Create src/ui/styles.ts**

```typescript
export const PANEL_STYLES = `
  #promptlite-panel {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 0;
    right: 0;
    background: #1e1e2e;
    border: 1px solid #3a3a5c;
    border-radius: 10px;
    padding: 12px 14px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 13px;
    color: #cdd6f4;
    z-index: 99999;
    box-shadow: 0 4px 24px rgba(0,0,0,0.4);
    animation: promptlite-slide-in 0.15s ease;
  }
  @keyframes promptlite-slide-in {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  #promptlite-panel .pl-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    font-size: 11px;
    color: #a6adc8;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  #promptlite-panel .pl-savings {
    color: #a6e3a1;
    font-weight: 600;
  }
  #promptlite-panel .pl-text {
    background: #2a2a3e;
    border-radius: 6px;
    padding: 8px 10px;
    line-height: 1.5;
    margin-bottom: 8px;
    cursor: pointer;
    border: 1px solid transparent;
    transition: border-color 0.15s;
  }
  #promptlite-panel .pl-text:hover {
    border-color: #89b4fa;
  }
  #promptlite-panel .pl-apply-btn {
    background: #89b4fa;
    color: #1e1e2e;
    border: none;
    border-radius: 6px;
    padding: 5px 12px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s;
  }
  #promptlite-panel .pl-apply-btn:hover { background: #74c7ec; }
  #promptlite-panel .pl-close {
    background: none;
    border: none;
    color: #a6adc8;
    cursor: pointer;
    font-size: 16px;
    line-height: 1;
    padding: 0;
  }
`;

export function injectStyles(): void {
  if (document.getElementById('promptlite-styles')) return;
  const style = document.createElement('style');
  style.id = 'promptlite-styles';
  style.textContent = PANEL_STYLES;
  document.head.appendChild(style);
}
```

- [ ] **Step 2: Create src/ui/SuggestionPanel.tsx**

```tsx
import { h, render } from 'preact';
import { useState } from 'preact/hooks';
import type { CompressResult } from '@promptlite/core';

interface Props {
  result: CompressResult;
  onApply: (text: string) => void;
  onDismiss: () => void;
}

function SuggestionPanel({ result, onApply, onDismiss }: Props) {
  const [applied, setApplied] = useState(false);

  function handleApply() {
    onApply(result.compressed);
    setApplied(true);
    setTimeout(onDismiss, 800);
  }

  return (
    <div id="promptlite-panel">
      <div class="pl-header">
        <span>PromptLite suggestion</span>
        <span class="pl-savings">
          {result.originalTokens} → {result.compressedTokens} tokens
          {result.savedPercent > 0 && ` (${result.savedPercent}% saved)`}
        </span>
        <button class="pl-close" onClick={onDismiss} title="Dismiss">×</button>
      </div>
      <div class="pl-text" onClick={handleApply} title="Click to use this version">
        {result.compressed}
      </div>
      <button class="pl-apply-btn" onClick={handleApply} disabled={applied}>
        {applied ? '✓ Applied' : 'Use this'}
      </button>
    </div>
  );
}

let panelContainer: HTMLElement | null = null;

export function showPanel(
  anchorEl: HTMLElement,
  result: CompressResult,
  onApply: (text: string) => void
): void {
  removePanel();
  panelContainer = document.createElement('div');
  panelContainer.style.position = 'relative';
  anchorEl.parentElement?.insertBefore(panelContainer, anchorEl);

  render(
    <SuggestionPanel
      result={result}
      onApply={onApply}
      onDismiss={removePanel}
    />,
    panelContainer
  );
}

export function removePanel(): void {
  if (panelContainer) {
    render(null, panelContainer);
    panelContainer.remove();
    panelContainer = null;
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add packages/browser-extension/src/ui/
git commit -m "feat(browser): add Preact suggestion panel UI with token savings display"
```

---

## Task 5: Settings Storage (BYOK key + toggle)

**Files:**
- Create: `packages/browser-extension/src/settings/storage.ts`

- [ ] **Step 1: Create src/settings/storage.ts**

```typescript
export interface Settings {
  enabled: boolean;
  apiKey: string;
  provider: 'anthropic' | 'openai' | 'none';
}

const DEFAULTS: Settings = {
  enabled: true,
  apiKey: '',
  provider: 'none',
};

export async function getSettings(): Promise<Settings> {
  return new Promise(resolve => {
    chrome.storage.local.get(DEFAULTS, result => resolve(result as Settings));
  });
}

export async function saveSettings(partial: Partial<Settings>): Promise<void> {
  return new Promise(resolve => {
    chrome.storage.local.set(partial, resolve);
  });
}
```

- [ ] **Step 2: Commit**

```bash
git add packages/browser-extension/src/settings/storage.ts
git commit -m "feat(browser): add chrome.storage wrapper for BYOK settings"
```

---

## Task 6: Background Service Worker (BYOK Relay)

**Files:**
- Create: `packages/browser-extension/src/background.ts`

MV3 content scripts cannot call external APIs directly due to CSP. The background service worker relays BYOK calls.

- [ ] **Step 1: Create src/background.ts**

```typescript
import { aiEnhancePrompt } from '@promptlite/core';
import { getSettings } from './settings/storage';

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== 'AI_ENHANCE') return false;

  getSettings().then(async settings => {
    if (settings.provider === 'none' || !settings.apiKey) {
      sendResponse({ error: 'No API key configured' });
      return;
    }
    try {
      const result = await aiEnhancePrompt(message.prompt, {
        provider: settings.provider,
        apiKey: settings.apiKey,
      });
      sendResponse({ result });
    } catch (err) {
      sendResponse({ error: String(err) });
    }
  });

  return true; // keeps message channel open for async response
});
```

- [ ] **Step 2: Commit**

```bash
git add packages/browser-extension/src/background.ts
git commit -m "feat(browser): add service worker to relay BYOK API calls from content script"
```

---

## Task 7: Content Script — Main Injector

**Files:**
- Create: `packages/browser-extension/src/content/injector.ts`

This is the entry point for the content script. It ties together detector, observer, compress, and UI.

- [ ] **Step 1: Create src/content/injector.ts**

```typescript
import { compress } from '@promptlite/core';
import { getInputSelector } from './detector';
import { watchInput } from './observer';
import { showPanel, removePanel } from '../ui/SuggestionPanel';
import { injectStyles } from '../ui/styles';
import { getSettings } from '../settings/storage';

async function init(): Promise<void> {
  const settings = await getSettings();
  if (!settings.enabled) return;

  injectStyles();

  const hostname = location.hostname;
  const selector = getInputSelector(hostname);

  function attachToInput(el: HTMLElement): void {
    watchInput(el, text => {
      if (text.length < 20) { removePanel(); return; }

      const result = compress(text, { codeAware: false });
      if (result.savedPercent < 5) { removePanel(); return; }

      showPanel(el, result, (optimized) => {
        if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
          el.value = optimized;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          el.textContent = optimized;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    });
  }

  // Wait for input to appear (SPAs load content dynamically)
  const observer = new MutationObserver(() => {
    const el = document.querySelector<HTMLElement>(selector);
    if (el) {
      observer.disconnect();
      attachToInput(el);
    }
  });

  const existing = document.querySelector<HTMLElement>(selector);
  if (existing) {
    attachToInput(existing);
  } else {
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

init();
```

- [ ] **Step 2: Build the extension**

```bash
cd packages/browser-extension && npm run build
```

Expected: `dist/` created with `background.js`, `content.js`, `popup.js`, `manifest.json`.

- [ ] **Step 3: Load in Chrome for manual testing**

1. Open `chrome://extensions`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked" → select `packages/browser-extension/dist/`
4. Open `https://claude.ai` or `https://chatgpt.com`
5. Type a verbose prompt: `"Can you please help me understand how I should approach building a REST API in Node.js?"`
6. Verify: suggestion panel appears above the input box after ~400ms debounce
7. Verify: panel shows token count (`24 → 14 tokens, 42% saved`)
8. Click "Use this" — verify input box updates with compressed prompt

- [ ] **Step 4: Commit**

```bash
git add packages/browser-extension/src/content/injector.ts
git commit -m "feat(browser): add content script injector wiring detector, observer, and panel"
```

---

## Task 8: Extension Popup (BYOK Key Entry)

**Files:**
- Create: `packages/browser-extension/src/popup/popup.html`
- Create: `packages/browser-extension/src/popup/Popup.tsx`
- Create: `packages/browser-extension/src/popup/index.tsx`

- [ ] **Step 1: Create src/popup/popup.html**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PromptLite</title>
  <style>
    body { width: 280px; padding: 16px; font-family: -apple-system, sans-serif;
           background: #1e1e2e; color: #cdd6f4; margin: 0; }
    h2 { margin: 0 0 12px; font-size: 16px; }
    label { font-size: 12px; color: #a6adc8; display: block; margin-bottom: 4px; }
    input, select { width: 100%; box-sizing: border-box; padding: 7px 9px;
                    border-radius: 6px; border: 1px solid #3a3a5c;
                    background: #2a2a3e; color: #cdd6f4; font-size: 13px;
                    margin-bottom: 10px; }
    button { width: 100%; padding: 8px; border-radius: 6px; border: none;
             background: #89b4fa; color: #1e1e2e; font-weight: 600;
             font-size: 13px; cursor: pointer; }
    .status { font-size: 11px; color: #a6e3a1; text-align: center; margin-top: 8px; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script src="popup.js"></script>
</body>
</html>
```

- [ ] **Step 2: Create src/popup/Popup.tsx**

```tsx
import { h } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { getSettings, saveSettings } from '../settings/storage';

export function Popup() {
  const [apiKey, setApiKey] = useState('');
  const [provider, setProvider] = useState<'anthropic' | 'openai' | 'none'>('none');
  const [enabled, setEnabled] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings().then(s => {
      setApiKey(s.apiKey);
      setProvider(s.provider);
      setEnabled(s.enabled);
    });
  }, []);

  async function handleSave() {
    await saveSettings({ apiKey, provider, enabled });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div>
      <h2>PromptLite ✦</h2>
      <label>
        <input
          type="checkbox"
          checked={enabled}
          onChange={e => setEnabled((e.target as HTMLInputElement).checked)}
        />
        {' '}Extension enabled
      </label>
      <label>Pro AI provider (optional)</label>
      <select value={provider} onChange={e => setProvider((e.target as HTMLSelectElement).value as any)}>
        <option value="none">None (rule-based only — free)</option>
        <option value="anthropic">Anthropic (Claude Haiku)</option>
        <option value="openai">OpenAI (GPT-4o-mini)</option>
      </select>
      {provider !== 'none' && (
        <>
          <label>API Key</label>
          <input
            type="password"
            value={apiKey}
            onInput={e => setApiKey((e.target as HTMLInputElement).value)}
            placeholder="sk-... or sk-ant-..."
          />
        </>
      )}
      <button onClick={handleSave}>Save</button>
      {saved && <div class="status">✓ Saved</div>}
    </div>
  );
}
```

- [ ] **Step 3: Create src/popup/index.tsx**

```tsx
import { h, render } from 'preact';
import { Popup } from './Popup';

render(<Popup />, document.getElementById('root')!);
```

- [ ] **Step 4: Build and test popup manually**

```bash
cd packages/browser-extension && npm run build
```

1. Reload extension in `chrome://extensions`
2. Click the PromptLite icon in Chrome toolbar
3. Verify popup shows toggle + provider dropdown
4. Select "Anthropic", enter a test API key, click Save
5. Reopen popup — verify key is still there

- [ ] **Step 5: Commit**

```bash
git add packages/browser-extension/src/popup/
git commit -m "feat(browser): add extension popup for BYOK key entry and enable/disable toggle"
```

---

## Task 9: Build for Firefox + Edge + Final Verification

- [ ] **Step 1: Add Firefox compatibility to manifest.json**

Add `"browser_specific_settings"` to `manifest.json`:
```json
{
  "manifest_version": 3,
  "name": "PromptLite",
  "version": "0.1.0",
  "description": "Save AI credits automatically. Compresses your prompts before you send them.",
  "browser_specific_settings": {
    "gecko": { "id": "promptlite@promptlite.dev", "strict_min_version": "109.0" }
  },
  "permissions": ["storage", "activeTab"],
  ...
}
```

- [ ] **Step 2: Run full test suite**

```bash
cd packages/browser-extension && npx jest
```

Expected: PASS — all tests passed.

- [ ] **Step 3: Production build**

```bash
cd packages/browser-extension && npm run build -- --mode production
```

Expected: `dist/` with minified bundles. Total JS size should be under 500KB.

- [ ] **Step 4: Test on all 3 platforms**

Manual checklist:
- [ ] Load in Chrome — test on ChatGPT with verbose prompt, confirm panel appears
- [ ] Load in Chrome — test on Claude.ai, confirm panel appears
- [ ] Load in Firefox (`about:debugging` → Load Temporary Add-on → select `manifest.json`) — confirm no errors
- [ ] Test "Use this" button replaces prompt text correctly on both platforms
- [ ] Test popup save/load of API key

- [ ] **Step 5: Final commit**

```bash
git add packages/browser-extension/manifest.json
git commit -m "feat(browser): add Firefox compatibility and finalize browser extension v0.1"
```

---

## Final File Tree After Plan 2

```
packages/browser-extension/
├── manifest.json
├── package.json
├── tsconfig.json
├── webpack.config.js
├── dist/               ← loadable extension
├── src/
│   ├── background.ts
│   ├── content/
│   │   ├── detector.ts
│   │   ├── observer.ts
│   │   └── injector.ts
│   ├── ui/
│   │   ├── SuggestionPanel.tsx
│   │   └── styles.ts
│   ├── settings/
│   │   └── storage.ts
│   └── popup/
│       ├── popup.html
│       ├── Popup.tsx
│       └── index.tsx
└── tests/
    ├── detector.test.ts
    └── observer.test.ts
```

**Next:** Plan 3 — VS Code Extension (developer-focused, code-aware compression, targets Copilot Chat, Claude for VS Code, and Cursor).
