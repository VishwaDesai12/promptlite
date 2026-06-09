import * as vscode from 'vscode';
import type { CompressResult } from '@promptlite/core';

export function buildPanelHtml(result: CompressResult, hasEditorTarget: boolean): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body { font-family: var(--vscode-font-family); padding: 16px;
         background: var(--vscode-editor-background);
         color: var(--vscode-editor-foreground); }
  .header { font-size: 11px; color: var(--vscode-descriptionForeground); margin-bottom: 8px; }
  .savings { color: #a6e3a1; font-weight: 600; }
  .compressed { background: var(--vscode-input-background);
                border: 1px solid var(--vscode-input-border, #3a3a5c);
                border-radius: 6px; padding: 10px 12px; line-height: 1.6;
                margin-bottom: 12px; font-size: 13px; white-space: pre-wrap; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; }
  button { background: var(--vscode-button-background);
           color: var(--vscode-button-foreground);
           border: none; border-radius: 4px; padding: 6px 16px;
           cursor: pointer; font-size: 13px; }
  button.secondary { background: var(--vscode-button-secondaryBackground);
                     color: var(--vscode-button-secondaryForeground); }
  .diff { margin-top: 16px; font-size: 12px; }
  .diff del { background: rgba(255,80,80,0.18); color: #f38ba8;
              text-decoration: none; border-radius: 2px; padding: 0 2px; }
  .diff ins { background: rgba(80,200,80,0.18); color: #a6e3a1;
              text-decoration: none; border-radius: 2px; padding: 0 2px; }
  .orig { font-size: 11px; color: var(--vscode-descriptionForeground); margin-top: 12px; }
</style>
</head>
<body>
<div class="header">
  PromptLite suggestion —
  <span class="savings">${result.originalTokens} → ${result.compressedTokens} tokens (${result.savedPercent}% saved)</span>
</div>
<div class="compressed">${escapeHtml(result.compressed)}</div>
<div class="actions">
  ${hasEditorTarget
    ? '<button onclick="applyToEditor()">Replace in Editor</button>'
    : '<button onclick="copyClipboard()">Copy to Clipboard</button>'
  }
  <button class="secondary" onclick="copyClipboard()">Copy</button>
  <button class="secondary" onclick="dismiss()">Dismiss</button>
</div>
<details class="orig">
  <summary>Original prompt</summary>
  <pre>${escapeHtml(result.original)}</pre>
</details>
<script>
  const vscode = acquireVsCodeApi();
  const optimized = ${JSON.stringify(result.compressed)};
  function applyToEditor() { vscode.postMessage({ type: 'applyToEditor', text: optimized }); }
  function copyClipboard()  { vscode.postMessage({ type: 'copyClipboard', text: optimized }); }
  function dismiss()        { vscode.postMessage({ type: 'dismiss' }); }
</script>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function showSuggestionPanel(
  context: vscode.ExtensionContext,
  result: CompressResult,
  onApplyToEditor?: (text: string) => void
): void {
  const panel = vscode.window.createWebviewPanel(
    'promptlite',
    `PromptLite — ${result.savedPercent}% saved`,
    vscode.ViewColumn.Beside,
    { enableScripts: true }
  );

  panel.webview.html = buildPanelHtml(result, !!onApplyToEditor);

  panel.webview.onDidReceiveMessage(msg => {
    if (msg.type === 'applyToEditor' && onApplyToEditor) {
      onApplyToEditor(msg.text as string);
      panel.dispose();
    }
    if (msg.type === 'copyClipboard') {
      vscode.env.clipboard.writeText(msg.text as string).then(() => {
        vscode.window.showInformationMessage(
          `PromptLite: Copied (${result.savedPercent}% fewer tokens)`
        );
        panel.dispose();
      });
    }
    if (msg.type === 'dismiss') panel.dispose();
  }, undefined, context.subscriptions);
}
