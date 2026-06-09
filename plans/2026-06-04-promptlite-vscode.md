# PromptLite VS Code Extension — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a VS Code extension that intercepts prompt input in GitHub Copilot Chat, Claude for VS Code, and Cursor's AI chat panels, offering a code-aware token-optimized suggestion developers can apply with one click.

**Architecture:** VS Code extension API with a `ChatParticipant` registration for Copilot Chat integration, a `WebviewPanel` for the suggestion sidebar, and a command-based trigger. Since VS Code extensions cannot inject into third-party webviews (Cursor, Claude), those integrations use a clipboard-watch + command palette approach as a clean fallback. Code-aware mode from `@promptlite/core` is always enabled — natural language is compressed, code blocks are preserved.

**Tech Stack:** TypeScript, VS Code Extension API (`vscode`), `@promptlite/core` (Plan 1), `esbuild` (fast bundler for extensions), Jest

---

## File Map

| File | Responsibility |
|---|---|
| `packages/vscode-extension/package.json` | VS Code extension manifest + dependencies |
| `packages/vscode-extension/tsconfig.json` | TypeScript config |
| `packages/vscode-extension/esbuild.mjs` | Build script |
| `packages/vscode-extension/src/extension.ts` | Extension entry point — registers commands + participant |
| `packages/vscode-extension/src/compressor.ts` | Wraps `@promptlite/core` compress() with codeAware:true |
| `packages/vscode-extension/src/panel.ts` | Webview panel — shows suggestion + apply button |
| `packages/vscode-extension/src/copilot.ts` | GitHub Copilot Chat participant integration |
| `packages/vscode-extension/src/byok.ts` | Reads BYOK key from VS Code SecretStorage |
| `packages/vscode-extension/src/settings.ts` | Reads/writes VS Code workspace settings |
| `packages/vscode-extension/tests/compressor.test.ts` | Compression tests (code-aware always on) |
| `packages/vscode-extension/tests/panel.test.ts` | Panel HTML generation tests |

---

## Task 1: VS Code Extension Package Setup

**Files:**
- Create: `packages/vscode-extension/package.json`
- Create: `packages/vscode-extension/tsconfig.json`
- Create: `packages/vscode-extension/esbuild.mjs`

- [ ] **Step 1: Create package.json**

This doubles as the VS Code extension manifest (`contributes`, `activationEvents`, `engines`):

```json
{
  "name": "promptlite",
  "displayName": "PromptLite",
  "description": "Save AI coding credits. Token-optimized prompts for Copilot, Claude, and Cursor.",
  "version": "0.1.0",
  "publisher": "promptlite",
  "engines": { "vscode": "^1.85.0" },
  "categories": ["Other", "AI"],
  "activationEvents": ["onStartupFinished"],
  "main": "./dist/extension.js",
  "contributes": {
    "commands": [
      {
        "command": "promptlite.optimizeClipboard",
        "title": "PromptLite: Optimize Clipboard Prompt"
      },
      {
        "command": "promptlite.openPanel",
        "title": "PromptLite: Open Suggestion Panel"
      },
      {
        "command": "promptlite.setApiKey",
        "title": "PromptLite: Set API Key (Pro)"
      }
    ],
    "keybindings": [
      {
        "command": "promptlite.optimizeClipboard",
        "key": "ctrl+shift+p ctrl+shift+o",
        "mac": "cmd+shift+p cmd+shift+o"
      }
    ],
    "configuration": {
      "title": "PromptLite",
      "properties": {
        "promptlite.enabled": {
          "type": "boolean",
          "default": true,
          "description": "Enable/disable PromptLite suggestions"
        },
        "promptlite.provider": {
          "type": "string",
          "enum": ["none", "anthropic", "openai"],
          "default": "none",
          "description": "AI provider for pro-tier semantic optimization"
        },
        "promptlite.minSavingsPercent": {
          "type": "number",
          "default": 5,
          "description": "Only show suggestion when savings exceed this % threshold"
        }
      }
    },
    "chatParticipants": [
      {
        "id": "promptlite.optimizer",
        "name": "promptlite",
        "description": "Optimize your prompt to save tokens before sending"
      }
    ]
  },
  "scripts": {
    "build": "node esbuild.mjs",
    "dev": "node esbuild.mjs --watch",
    "test": "jest",
    "package": "vsce package"
  },
  "dependencies": {
    "@promptlite/core": "*"
  },
  "devDependencies": {
    "@types/jest": "^29.5.0",
    "@types/node": "^20.0.0",
    "@types/vscode": "^1.85.0",
    "esbuild": "^0.20.0",
    "jest": "^29.5.0",
    "ts-jest": "^29.1.0",
    "typescript": "^5.0.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "declaration": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 3: Create esbuild.mjs**

```js
import esbuild from 'esbuild';

const watch = process.argv.includes('--watch');

const ctx = await esbuild.context({
  entryPoints: ['src/extension.ts'],
  bundle: true,
  outfile: 'dist/extension.js',
  external: ['vscode'],
  format: 'cjs',
  platform: 'node',
  sourcemap: true,
  minify: !watch,
});

if (watch) {
  await ctx.watch();
  console.log('Watching...');
} else {
  await ctx.rebuild();
  ctx.dispose();
  console.log('Build complete.');
}
```

- [ ] **Step 4: Install dependencies**

```bash
cd packages/vscode-extension && npm install
```

- [ ] **Step 5: Commit**

```bash
git add packages/vscode-extension/
git commit -m "chore(vscode): scaffold VS Code extension package with esbuild"
```

---

## Task 2: Compressor Wrapper (Code-Aware Always On)

**Files:**
- Create: `packages/vscode-extension/src/compressor.ts`
- Create: `packages/vscode-extension/tests/compressor.test.ts`

- [ ] **Step 1: Write failing tests**

`packages/vscode-extension/tests/compressor.test.ts`:
```typescript
import { optimizePrompt } from '../src/compressor';

test('compresses verbose developer prompt', () => {
  const result = optimizePrompt(
    'Can you please help me understand how I should fix this memory leak in my Node.js application?'
  );
  expect(result.compressedTokens).toBeLessThan(result.originalTokens);
  expect(result.savedPercent).toBeGreaterThan(0);
});

test('preserves code blocks — does not compress code', () => {
  const result = optimizePrompt(
    'Can you please explain what this does:\n```js\nbasically const x = require("fs");\n```'
  );
  expect(result.compressed).toContain('basically const x');
});

test('compresses natural language around code blocks', () => {
  const result = optimizePrompt(
    'Can you please explain what this does:\n```js\nconst x = 1;\n```'
  );
  expect(result.compressed).not.toContain('Can you please');
});

test('returns original unchanged when no savings', () => {
  const result = optimizePrompt('Fix bug');
  expect(result.compressed).toBe('Fix bug');
  expect(result.savedPercent).toBe(0);
});
```

- [ ] **Step 2: Run to confirm they fail**

```bash
cd packages/vscode-extension && npx jest tests/compressor.test.ts
```

Expected: FAIL — `Cannot find module '../src/compressor'`

- [ ] **Step 3: Create src/compressor.ts**

```typescript
import { compress } from '@promptlite/core';
import type { CompressResult } from '@promptlite/core';

export function optimizePrompt(prompt: string): CompressResult {
  return compress(prompt, { codeAware: true });
}
```

- [ ] **Step 4: Run tests**

```bash
cd packages/vscode-extension && npx jest tests/compressor.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/vscode-extension/src/compressor.ts packages/vscode-extension/tests/compressor.test.ts
git commit -m "feat(vscode): add code-aware compressor wrapper"
```

---

## Task 3: Settings + BYOK Secret Storage

**Files:**
- Create: `packages/vscode-extension/src/settings.ts`
- Create: `packages/vscode-extension/src/byok.ts`

- [ ] **Step 1: Create src/settings.ts**

```typescript
import * as vscode from 'vscode';

export interface PromptLiteSettings {
  enabled: boolean;
  provider: 'none' | 'anthropic' | 'openai';
  minSavingsPercent: number;
}

export function getSettings(): PromptLiteSettings {
  const cfg = vscode.workspace.getConfiguration('promptlite');
  return {
    enabled: cfg.get<boolean>('enabled', true),
    provider: cfg.get<'none' | 'anthropic' | 'openai'>('provider', 'none'),
    minSavingsPercent: cfg.get<number>('minSavingsPercent', 5),
  };
}
```

- [ ] **Step 2: Create src/byok.ts**

```typescript
import * as vscode from 'vscode';

const SECRET_KEY = 'promptlite.apiKey';

export async function getApiKey(
  secrets: vscode.SecretStorage
): Promise<string | undefined> {
  return secrets.get(SECRET_KEY);
}

export async function setApiKey(
  secrets: vscode.SecretStorage,
  key: string
): Promise<void> {
  await secrets.store(SECRET_KEY, key);
}

export async function promptAndSaveApiKey(
  context: vscode.ExtensionContext
): Promise<void> {
  const key = await vscode.window.showInputBox({
    prompt: 'Enter your API key (Anthropic or OpenAI)',
    password: true,
    placeHolder: 'sk-ant-... or sk-...',
  });
  if (key) {
    await setApiKey(context.secrets, key);
    vscode.window.showInformationMessage('PromptLite: API key saved securely.');
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add packages/vscode-extension/src/settings.ts packages/vscode-extension/src/byok.ts
git commit -m "feat(vscode): add settings reader and SecretStorage BYOK key management"
```

---

## Task 4: Suggestion Webview Panel

**Files:**
- Create: `packages/vscode-extension/src/panel.ts`
- Create: `packages/vscode-extension/tests/panel.test.ts`

- [ ] **Step 1: Write failing tests**

`packages/vscode-extension/tests/panel.test.ts`:
```typescript
import { buildPanelHtml } from '../src/panel';

test('panel HTML contains compressed text', () => {
  const html = buildPanelHtml({
    original: 'Can you please help me fix this',
    compressed: 'Help me fix this',
    originalTokens: 8,
    compressedTokens: 4,
    savedPercent: 50,
  });
  expect(html).toContain('Help me fix this');
  expect(html).toContain('50%');
  expect(html).toContain('8 →');
});

test('panel HTML contains apply button', () => {
  const html = buildPanelHtml({
    original: 'test',
    compressed: 'test',
    originalTokens: 1,
    compressedTokens: 1,
    savedPercent: 0,
  });
  expect(html).toContain('Apply');
});
```

- [ ] **Step 2: Run to confirm they fail**

```bash
cd packages/vscode-extension && npx jest tests/panel.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Create src/panel.ts**

```typescript
import * as vscode from 'vscode';
import type { CompressResult } from '@promptlite/core';

export function buildPanelHtml(result: CompressResult): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body { font-family: var(--vscode-font-family); padding: 16px;
         background: var(--vscode-editor-background);
         color: var(--vscode-editor-foreground); }
  .header { font-size: 11px; color: var(--vscode-descriptionForeground);
             margin-bottom: 8px; }
  .savings { color: #a6e3a1; font-weight: 600; }
  .compressed { background: var(--vscode-input-background);
                border: 1px solid var(--vscode-input-border, #3a3a5c);
                border-radius: 6px; padding: 10px 12px; line-height: 1.6;
                margin-bottom: 12px; font-size: 13px; white-space: pre-wrap; }
  button { background: var(--vscode-button-background);
           color: var(--vscode-button-foreground);
           border: none; border-radius: 4px; padding: 6px 16px;
           cursor: pointer; font-size: 13px; margin-right: 8px; }
  .orig { font-size: 11px; color: var(--vscode-descriptionForeground);
          margin-top: 12px; }
</style>
</head>
<body>
<div class="header">
  PromptLite suggestion —
  <span class="savings">${result.originalTokens} → ${result.compressedTokens} tokens (${result.savedPercent}% saved)</span>
</div>
<div class="compressed">${escapeHtml(result.compressed)}</div>
<button onclick="apply()">Apply to clipboard</button>
<button onclick="dismiss()">Dismiss</button>
<details class="orig">
  <summary>Original</summary>
  <pre>${escapeHtml(result.original)}</pre>
</details>
<script>
  const vscode = acquireVsCodeApi();
  function apply() { vscode.postMessage({ type: 'apply', text: ${JSON.stringify(result.compressed)} }); }
  function dismiss() { vscode.postMessage({ type: 'dismiss' }); }
</script>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function showSuggestionPanel(
  context: vscode.ExtensionContext,
  result: CompressResult
): void {
  const panel = vscode.window.createWebviewPanel(
    'promptlite',
    `PromptLite — ${result.savedPercent}% saved`,
    vscode.ViewColumn.Beside,
    { enableScripts: true }
  );

  panel.webview.html = buildPanelHtml(result);

  panel.webview.onDidReceiveMessage(msg => {
    if (msg.type === 'apply') {
      vscode.env.clipboard.writeText(msg.text).then(() => {
        vscode.window.showInformationMessage(
          `PromptLite: Optimized prompt copied to clipboard (${result.savedPercent}% fewer tokens)`
        );
        panel.dispose();
      });
    }
    if (msg.type === 'dismiss') panel.dispose();
  }, undefined, context.subscriptions);
}
```

- [ ] **Step 4: Run tests**

```bash
cd packages/vscode-extension && npx jest tests/panel.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/vscode-extension/src/panel.ts packages/vscode-extension/tests/panel.test.ts
git commit -m "feat(vscode): add webview suggestion panel with apply-to-clipboard action"
```

---

## Task 5: Copilot Chat Participant Integration

**Files:**
- Create: `packages/vscode-extension/src/copilot.ts`

The Copilot Chat participant lets users type `@promptlite optimize my prompt here` in Copilot Chat. It returns the optimized version as a chat response they can copy.

- [ ] **Step 1: Create src/copilot.ts**

```typescript
import * as vscode from 'vscode';
import { optimizePrompt } from './compressor';

export function registerCopilotParticipant(
  context: vscode.ExtensionContext
): void {
  const participant = vscode.chat.createChatParticipant(
    'promptlite.optimizer',
    async (request, _ctx, stream, _token) => {
      const prompt = request.prompt.trim();
      if (!prompt) {
        stream.markdown('Paste your prompt after `@promptlite` to optimize it.');
        return;
      }

      const result = optimizePrompt(prompt);

      if (result.savedPercent < 5) {
        stream.markdown(`Your prompt is already concise (${result.originalTokens} tokens). No changes suggested.`);
        return;
      }

      stream.markdown(`**Optimized prompt** — ${result.originalTokens} → ${result.compressedTokens} tokens (**${result.savedPercent}% saved**)\n\n`);
      stream.markdown('```\n' + result.compressed + '\n```\n\n');
      stream.markdown(`_Copy the optimized version above and paste it into your chat._`);
    }
  );

  participant.iconPath = new vscode.ThemeIcon('sparkle');
  context.subscriptions.push(participant);
}
```

- [ ] **Step 2: Commit**

```bash
git add packages/vscode-extension/src/copilot.ts
git commit -m "feat(vscode): add @promptlite Copilot Chat participant"
```

---

## Task 6: Extension Entry Point + Commands

**Files:**
- Create: `packages/vscode-extension/src/extension.ts`

This wires together all modules. Registers 3 commands:
1. `promptlite.optimizeClipboard` — reads clipboard, compresses, writes back + shows panel
2. `promptlite.openPanel` — prompts user to paste text, shows panel with result
3. `promptlite.setApiKey` — opens input box to save API key

- [ ] **Step 1: Create src/extension.ts**

```typescript
import * as vscode from 'vscode';
import { optimizePrompt } from './compressor';
import { showSuggestionPanel } from './panel';
import { promptAndSaveApiKey } from './byok';
import { getSettings } from './settings';
import { registerCopilotParticipant } from './copilot';

export function activate(context: vscode.ExtensionContext): void {
  registerCopilotParticipant(context);

  context.subscriptions.push(
    vscode.commands.registerCommand('promptlite.optimizeClipboard', async () => {
      const settings = getSettings();
      if (!settings.enabled) return;

      const text = await vscode.env.clipboard.readText();
      if (!text.trim()) {
        vscode.window.showWarningMessage('PromptLite: Clipboard is empty.');
        return;
      }

      const result = optimizePrompt(text);
      if (result.savedPercent < settings.minSavingsPercent) {
        vscode.window.showInformationMessage(
          `PromptLite: Prompt already concise (${result.originalTokens} tokens, ${result.savedPercent}% potential savings — below threshold).`
        );
        return;
      }

      showSuggestionPanel(context, result);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('promptlite.openPanel', async () => {
      const settings = getSettings();
      if (!settings.enabled) return;

      const text = await vscode.window.showInputBox({
        prompt: 'Paste your AI prompt to optimize',
        placeHolder: 'Can you please help me understand how to...',
      });
      if (!text) return;

      const result = optimizePrompt(text);
      showSuggestionPanel(context, result);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('promptlite.setApiKey', () =>
      promptAndSaveApiKey(context)
    )
  );
}

export function deactivate(): void {}
```

- [ ] **Step 2: Build the extension**

```bash
cd packages/vscode-extension && npm run build
```

Expected: `dist/extension.js` created, no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add packages/vscode-extension/src/extension.ts
git commit -m "feat(vscode): wire extension entry point with commands and Copilot participant"
```

---

## Task 7: Manual Testing in VS Code

- [ ] **Step 1: Open the extension in VS Code Extension Development Host**

In VS Code, open the `packages/vscode-extension` folder, then press `F5` (or Run → Start Debugging). A new VS Code window opens with the extension loaded.

- [ ] **Step 2: Test optimizeClipboard command**

1. Copy this text to clipboard: `"Can you please help me understand how I should approach debugging a memory leak in my Node.js application in order to find the root cause?"`
2. Press `Ctrl+Shift+P` → type `PromptLite: Optimize Clipboard Prompt` → Enter
3. Verify: webview panel opens beside current editor
4. Verify: panel shows token savings (e.g., `18 → 9 tokens, 50% saved`)
5. Verify: compressed text makes sense and preserves meaning
6. Click "Apply to clipboard" → paste somewhere → verify the optimized text is pasted

- [ ] **Step 3: Test @promptlite in Copilot Chat**

1. Open GitHub Copilot Chat panel
2. Type: `@promptlite Can you please help me understand how to reverse a linked list in Python?`
3. Verify: response shows optimized version with token count

- [ ] **Step 4: Test code-aware mode**

Copy to clipboard:
```
Can you please explain what this function does:
```js
basically const factorial = n => n <= 1 ? 1 : n * factorial(n - 1);
```
```

Run `PromptLite: Optimize Clipboard Prompt`.
Verify:
- `"Can you please explain"` is compressed in the natural language part
- `"basically const factorial"` inside the code block is preserved unchanged

- [ ] **Step 5: Run full test suite**

```bash
cd packages/vscode-extension && npx jest
```

Expected: PASS.

- [ ] **Step 6: Final commit**

```bash
git commit -m "test(vscode): verify extension passes all tests and manual testing complete"
```

---

## Task 8: Package for VS Code Marketplace

- [ ] **Step 1: Install vsce**

```bash
npm install -g @vscode/vsce
```

- [ ] **Step 2: Add .vscodeignore**

Create `packages/vscode-extension/.vscodeignore`:
```
.vscode/**
src/**
tests/**
node_modules/**
*.map
tsconfig.json
esbuild.mjs
jest.config.js
```

- [ ] **Step 3: Package the extension**

```bash
cd packages/vscode-extension && vsce package
```

Expected: `promptlite-0.1.0.vsix` created.

- [ ] **Step 4: Install locally to verify**

```bash
code --install-extension promptlite-0.1.0.vsix
```

Reopen VS Code. Extension should appear in Extensions panel as installed.

- [ ] **Step 5: Final commit**

```bash
git add packages/vscode-extension/.vscodeignore
git commit -m "chore(vscode): add .vscodeignore and package extension as .vsix"
```

---

## Final File Tree After Plan 3

```
packages/vscode-extension/
├── package.json          ← also the VS Code extension manifest
├── tsconfig.json
├── esbuild.mjs
├── .vscodeignore
├── promptlite-0.1.0.vsix ← installable extension
├── dist/
│   └── extension.js
├── src/
│   ├── extension.ts      ← activate() entry point
│   ├── compressor.ts     ← code-aware compress() wrapper
│   ├── panel.ts          ← webview suggestion panel
│   ├── copilot.ts        ← @promptlite chat participant
│   ├── byok.ts           ← SecretStorage API key management
│   └── settings.ts       ← workspace config reader
└── tests/
    ├── compressor.test.ts
    └── panel.test.ts
```

---

## Full Project Summary

After all 3 plans, the complete monorepo:

```
promptlite/
├── package.json                    ← npm workspaces root
├── packages/
│   ├── core/                       ← shared compression library
│   ├── browser-extension/          ← Chrome/Firefox/Edge extension
│   └── vscode-extension/           ← VS Code extension (.vsix)
└── docs/superpowers/plans/
    ├── 2026-06-04-promptlite-core.md
    ├── 2026-06-04-promptlite-browser.md
    └── 2026-06-04-promptlite-vscode.md
```

**GitHub release strategy:** Publish `@promptlite/core` to npm (open source). Submit browser extension to Chrome Web Store + Firefox Add-ons. Submit VS Code extension to VS Code Marketplace. All three link back to the GitHub monorepo.
