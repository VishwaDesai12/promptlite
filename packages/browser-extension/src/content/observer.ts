export type InputCallback = (text: string) => void;

function getText(el: HTMLElement): string {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    return el.value;
  }
  // For contenteditable (ProseMirror, Quill, etc.) use innerText to preserve
  // newlines and avoid raw HTML leaking into our compression
  return el.innerText ?? el.textContent ?? '';
}

export function watchInput(
  el: HTMLElement,
  callback: InputCallback,
  debounceMs = 400
): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;

  function schedule() {
    const text = getText(el).trim();
    if (timer) clearTimeout(timer);
    if (!text) return;
    timer = setTimeout(() => callback(text), debounceMs);
  }

  // Standard input event — works on textarea/input and some contenteditable
  el.addEventListener('input', schedule);

  // Fallback for rich editors (ProseMirror, Quill) that mutate the DOM
  // directly without firing a standard input event
  let mutationTimer: ReturnType<typeof setTimeout> | null = null;
  const mutationObserver = new MutationObserver(() => {
    if (mutationTimer) clearTimeout(mutationTimer);
    mutationTimer = setTimeout(schedule, 50);
  });

  if (el.isContentEditable) {
    mutationObserver.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  return () => {
    el.removeEventListener('input', schedule);
    mutationObserver.disconnect();
    if (timer) clearTimeout(timer);
    if (mutationTimer) clearTimeout(mutationTimer);
  };
}
