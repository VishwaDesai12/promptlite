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
      <div class="toggle-row">
        <input
          type="checkbox"
          id="enabled"
          checked={enabled}
          onChange={e => setEnabled((e.target as HTMLInputElement).checked)}
        />
        <label for="enabled" style={{ marginBottom: 0 }}>Extension enabled</label>
      </div>
      <label>Pro AI provider (optional)</label>
      <select value={provider} onChange={e => setProvider((e.target as HTMLSelectElement).value as 'anthropic' | 'openai' | 'none')}>
        <option value="none">None — rule-based only (free)</option>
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
