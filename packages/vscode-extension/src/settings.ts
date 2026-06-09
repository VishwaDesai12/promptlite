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
