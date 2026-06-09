import * as vscode from 'vscode';
import { optimizePrompt } from './compressor';

export function registerCopilotParticipant(context: vscode.ExtensionContext): void {
  const participant = vscode.chat.createChatParticipant(
    'promptlite.optimizer',
    async (request, _ctx, stream, _token) => {
      const prompt = request.prompt.trim();

      if (!prompt) {
        stream.markdown(
          'Paste your prompt after `@promptlite` to optimize it.\n\n' +
          '**Slash commands:**\n' +
          '- `@promptlite /stats <prompt>` — token breakdown without changing anything\n' +
          '- `@promptlite /diff <prompt>` — show exactly what was removed\n' +
          '- `@promptlite <prompt>` — optimize and get the compressed version'
        );
        return;
      }

      if (request.command === 'stats') {
        const result = optimizePrompt(prompt);
        stream.markdown(
          `**Token analysis**\n\n` +
          `| | Tokens |\n|---|---|\n` +
          `| Original | **${result.originalTokens}** |\n` +
          `| Optimized | **${result.compressedTokens}** |\n` +
          `| Savings | **${result.savedPercent}%** (${result.originalTokens - result.compressedTokens} tokens) |\n\n` +
          (result.savedPercent >= 5
            ? `_Run \`@promptlite ${prompt}\` to get the optimized version._`
            : `_Prompt is already concise — no significant savings available._`)
        );
        return;
      }

      if (request.command === 'diff') {
        const result = optimizePrompt(prompt);
        if (result.savedPercent < 5) {
          stream.markdown(`Prompt is already concise (${result.originalTokens} tokens). Nothing to remove.`);
          return;
        }
        stream.markdown(`**What PromptLite removed** — ${result.savedPercent}% saved\n\n`);
        stream.markdown(buildDiffMarkdown(result.original, result.compressed));
        stream.markdown(`\n\n**Optimized prompt:**\n\`\`\`\n${result.compressed}\n\`\`\``);
        return;
      }

      // Default: optimize
      const result = optimizePrompt(prompt);
      if (result.savedPercent < 5) {
        stream.markdown(`Your prompt is already concise (${result.originalTokens} tokens). No changes suggested.`);
        return;
      }

      stream.markdown(
        `**Optimized prompt** — ${result.originalTokens} → ${result.compressedTokens} tokens (**${result.savedPercent}% saved**)\n\n` +
        `\`\`\`\n${result.compressed}\n\`\`\`\n\n` +
        `_Paste the optimized version above into your chat. Use \`@promptlite /diff\` to see what changed._`
      );
    }
  );

  participant.iconPath = new vscode.ThemeIcon('sparkle');

  // Slash commands shown in the Copilot Chat UI autocomplete
  (participant as any).commands = [
    { name: 'stats', description: 'Token breakdown without modifying the prompt' },
    { name: 'diff',  description: 'Show exactly what was removed vs original' },
  ];

  context.subscriptions.push(participant);
}

function buildDiffMarkdown(original: string, compressed: string): string {
  const origWords = original.split(/\b/);
  const compWords = new Set(compressed.split(/\b/));
  let result = '';
  for (const word of origWords) {
    if (word.trim() && !compWords.has(word)) {
      result += `~~${word}~~`;
    } else {
      result += word;
    }
  }
  return result;
}
