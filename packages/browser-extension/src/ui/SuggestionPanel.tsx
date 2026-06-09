import { h, render } from 'preact';
import { useState } from 'preact/hooks';
import type { CompressResult } from '@promptlite/core';
import { detectDarkMode } from './styles';

interface Props {
  result: CompressResult;
  onApply: (text: string) => void;
  onDismiss: () => void;
}

function SuggestionPanel({ result, onApply, onDismiss }: Props) {
  const [applied, setApplied] = useState(false);

  function handleClick() {
    if (applied) return;
    onApply(result.compressed);
    setApplied(true);
    setTimeout(onDismiss, 700);
  }

  return (
    <div id="promptlite-panel">
      <div class="pl-top">
        <span class="pl-label">PromptLite</span>
        <span class="pl-savings">
          {result.originalTokens} → {result.compressedTokens} tokens · {result.savedPercent}% saved
        </span>
        <button
          class="pl-close"
          // prevent focus from leaving the main input when clicking ×
          onMouseDown={(e) => e.preventDefault()}
          onClick={onDismiss}
        >×</button>
      </div>

      <div
        class={`pl-text${applied ? ' pl-applied' : ''}`}
        // preventDefault on mousedown keeps focus in the original AI input
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleClick}
      >
        {applied ? '✓ Applied' : result.compressed}
      </div>
    </div>
  );
}

let panelContainer: HTMLElement | null = null;

export function showPanel(
  anchorEl: HTMLElement,
  result: CompressResult,
  onApply: (text: string) => void
): void {
  removePanel();

  const isDark = detectDarkMode(anchorEl);
  const rect = anchorEl.getBoundingClientRect();
  const PANEL_WIDTH = Math.min(Math.max(rect.width, 380), window.innerWidth - 24);
  const left = Math.max(12, Math.min(rect.left, window.innerWidth - PANEL_WIDTH - 12));

  panelContainer = document.createElement('div');
  panelContainer.id = 'promptlite-container';
  panelContainer.className = isDark ? 'pl-dark' : 'pl-light';

  Object.assign(panelContainer.style, {
    position:      'fixed',
    left:          `${left}px`,
    top:           `${rect.top - 10}px`,
    transform:     'translateY(-100%)',
    width:         `${PANEL_WIDTH}px`,
    zIndex:        '2147483647',
    pointerEvents: 'auto',
  });

  document.body.appendChild(panelContainer);
  render(<SuggestionPanel result={result} onApply={onApply} onDismiss={removePanel} />, panelContainer);
  // NEVER auto-focus — must not steal focus from the user's input
}

export function removePanel(): void {
  if (panelContainer) {
    render(null, panelContainer);
    panelContainer.remove();
    panelContainer = null;
  }
}
