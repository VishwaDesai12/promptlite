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
