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
