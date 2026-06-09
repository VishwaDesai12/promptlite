import { compress } from '@promptlite/core';
import { showPanel, removePanel } from '../ui/SuggestionPanel';
import { injectStyles } from '../ui/styles';
import { getSettings } from '../settings/storage';

function findEditable(target: EventTarget | null): HTMLElement | null {
  if (!target || !(target instanceof HTMLElement)) return null;
  let el: HTMLElement | null = target;
  while (el && el !== document.body) {
    if (
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLInputElement ||
      (el.isContentEditable && el.getAttribute('contenteditable') !== 'false')
    ) {
      return el;
    }
    el = el.parentElement;
  }
  return null;
}

function getText(el: HTMLElement): string {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    return el.value;
  }
  return el.innerText || el.textContent || '';
}

function applyText(el: HTMLElement, text: string): void {
  el.focus();
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  document.execCommand('selectAll', false);
  document.execCommand('insertText', false, text);
  if (getText(el).trim() !== text.trim()) {
    el.textContent = text;
    el.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }
  const range = document.createRange();
  const sel = window.getSelection();
  if (sel) {
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }
}

const SKIP_KEYS = new Set([
  'Shift','Control','Alt','Meta','Tab','Escape','CapsLock',
  'ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
  'PageUp','PageDown','Home','End','Insert',
  'F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12',
]);

// Attach listener IMMEDIATELY — no async, no waiting for storage.
// Hanging on chrome.storage was preventing the listener from ever being attached.
try { injectStyles(); } catch { /* ignore */ }

let extensionEnabled = true;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

// Load settings in background — don't block listener attachment
getSettings()
  .then(s => { extensionEnabled = s.enabled; })
  .catch(() => { /* default: enabled */ });

window.addEventListener('keyup', (e: KeyboardEvent) => {
  if (!extensionEnabled) return;
  if (SKIP_KEYS.has(e.key)) return;
  if (e.key === 'Enter' && !e.shiftKey) { removePanel(); return; }

  const el = findEditable(e.target);
  if (!el) return;

  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    const text = getText(el).trim();
    if (text.split(/\s+/).length < 4) { removePanel(); return; }

    const result = compress(text, { codeAware: false });
    if (result.originalTokens <= result.compressedTokens) { removePanel(); return; }

    showPanel(el, result, optimized => applyText(el, optimized));
  }, 600);
}, { capture: true });
