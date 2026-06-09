import * as vscode from 'vscode';
import { countTokens } from '@promptlite/core';
import { optimizePrompt } from './compressor';
import { showSuggestionPanel } from './panel';
import { promptAndSaveApiKey } from './byok';
import { getSettings } from './settings';
import { registerCopilotParticipant } from './copilot';
import { PromptLiteCodeLensProvider } from './codelens';

export function activate(context: vscode.ExtensionContext): void {
  registerCopilotParticipant(context);
  registerCodeLens(context);
  registerStatusBar(context);
  registerCommands(context);
}

export function deactivate(): void {}

// ── Status bar: shows token count of selected text in real time ──────────────

function registerStatusBar(context: vscode.ExtensionContext): void {
  const bar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 99);
  bar.command = 'promptlite.optimizeSelection';
  bar.tooltip = 'PromptLite: click to optimize selection';
  context.subscriptions.push(bar);

  context.subscriptions.push(
    vscode.window.onDidChangeTextEditorSelection(event => {
      const { selection } = event.textEditor;
      if (selection.isEmpty) { bar.hide(); return; }

      const text = event.textEditor.document.getText(selection);
      if (!text.trim()) { bar.hide(); return; }

      const tokens = countTokens(text);
      bar.text = `$(sparkle) ${tokens} tokens`;
      bar.show();
    })
  );
}

// ── CodeLens: prompt / markdown files ────────────────────────────────────────

function registerCodeLens(context: vscode.ExtensionContext): void {
  const provider = new PromptLiteCodeLensProvider();
  context.subscriptions.push(
    vscode.languages.registerCodeLensProvider(
      [
        { language: 'markdown' },
        { pattern: '**/*.prompt' },
        { pattern: '**/*.txt' },
      ],
      provider
    )
  );
}

// ── Commands ──────────────────────────────────────────────────────────────────

function registerCommands(context: vscode.ExtensionContext): void {
  // Optimize selected text → replace in editor
  context.subscriptions.push(
    vscode.commands.registerCommand('promptlite.optimizeSelection', async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('PromptLite: No active editor.');
        return;
      }
      if (editor.selection.isEmpty) {
        vscode.window.showWarningMessage('PromptLite: Select text to optimize.');
        return;
      }

      const text = editor.document.getText(editor.selection);
      const settings = getSettings();
      const result = optimizePrompt(text);

      if (result.savedPercent < settings.minSavingsPercent) {
        vscode.window.showInformationMessage(
          `PromptLite: Already concise — ${result.originalTokens} tokens, ${result.savedPercent}% savings below threshold.`
        );
        return;
      }

      // Capture selection range before the panel opens (async)
      const savedSelection = editor.selection;
      showSuggestionPanel(context, result, async (optimized) => {
        const ed = vscode.window.activeTextEditor;
        if (ed) {
          await ed.edit(b => b.replace(savedSelection, optimized));
        }
      });
    })
  );

  // Optimize entire open document (triggered by CodeLens)
  context.subscriptions.push(
    vscode.commands.registerCommand('promptlite.optimizeDocument', async (result) => {
      if (!result) {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;
        result = optimizePrompt(editor.document.getText());
      }

      const editor = vscode.window.activeTextEditor;
      const fullRange = editor
        ? new vscode.Range(
            editor.document.positionAt(0),
            editor.document.positionAt(editor.document.getText().length)
          )
        : undefined;

      showSuggestionPanel(context, result, async (optimized) => {
        const ed = vscode.window.activeTextEditor;
        if (ed && fullRange) {
          await ed.edit(b => b.replace(fullRange, optimized));
        }
      });
    })
  );

  // Optimize clipboard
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
          `PromptLite: Prompt already concise (${result.originalTokens} tokens, ${result.savedPercent}% savings — below threshold).`
        );
        return;
      }

      showSuggestionPanel(context, result);
    })
  );

  // Manual panel with text input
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

  // Set BYOK API key
  context.subscriptions.push(
    vscode.commands.registerCommand('promptlite.setApiKey', () =>
      promptAndSaveApiKey(context)
    )
  );
}
