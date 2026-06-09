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
      const result = await aiEnhancePrompt(message.prompt as string, {
        provider: settings.provider,
        apiKey: settings.apiKey,
      });
      sendResponse({ result });
    } catch (err) {
      sendResponse({ error: String(err) });
    }
  });

  return true;
});
