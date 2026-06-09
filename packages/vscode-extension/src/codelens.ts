import * as vscode from 'vscode';
import { optimizePrompt } from './compressor';

export class PromptLiteCodeLensProvider implements vscode.CodeLensProvider {
  provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const text = document.getText().trim();
    if (!text || text.split(/\s+/).length < 4) return [];

    const result = optimizePrompt(text);
    if (result.savedPercent < 5) return [];

    const range = new vscode.Range(0, 0, 0, 0);
    return [
      new vscode.CodeLens(range, {
        title: `⚡ PromptLite: ${result.originalTokens} → ${result.compressedTokens} tokens (${result.savedPercent}% saved) — click to optimize`,
        command: 'promptlite.optimizeDocument',
        arguments: [result],
      }),
    ];
  }
}
