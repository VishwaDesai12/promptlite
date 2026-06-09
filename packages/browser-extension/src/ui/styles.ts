export const PANEL_STYLES = `
  /* ── Dark mode: metallic gradient wrapper acts as the border ── */
  #promptlite-container.pl-dark {
    background: linear-gradient(145deg,
      rgba(210,218,232,0.70) 0%,
      rgba(130,138,155,0.22) 35%,
      rgba(195,205,222,0.55) 65%,
      rgba(215,222,235,0.68) 100%
    );
    padding: 1px;
    border-radius: 23px;
    box-shadow:
      0 8px 40px rgba(0,0,0,0.55),
      0 2px 8px rgba(0,0,0,0.30),
      0 0 0 0.5px rgba(255,255,255,0.04);
  }

  #promptlite-container.pl-dark #promptlite-panel {
    background: rgba(13, 13, 20, 0.78);
    backdrop-filter: blur(36px) saturate(180%);
    -webkit-backdrop-filter: blur(36px) saturate(180%);
    border-radius: 22px;
    color: rgba(255,255,255,0.90);
    border: none;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.08);
  }
  #promptlite-container.pl-dark .pl-label   { color: rgba(255,255,255,0.28); }
  #promptlite-container.pl-dark .pl-savings { color: rgba(255,255,255,0.50); }
  #promptlite-container.pl-dark .pl-close   { color: rgba(255,255,255,0.28); }
  #promptlite-container.pl-dark .pl-close:hover { color: rgba(255,255,255,0.70); }
  #promptlite-container.pl-dark .pl-text {
    background: rgba(255,255,255,0.06);
    border: 0.5px solid rgba(255,255,255,0.11);
    color: rgba(255,255,255,0.88);
    caret-color: rgba(255,255,255,0.7);
  }
  #promptlite-container.pl-dark .pl-text:focus {
    background: rgba(255,255,255,0.09);
    border-color: rgba(255,255,255,0.20);
    outline: none;
  }
  #promptlite-container.pl-dark .pl-hint { color: rgba(255,255,255,0.22); }

  /* ── Light mode: iOS Liquid Glass bubble ── */
  #promptlite-container.pl-light {
    /* gradient border simulates light refracting at the glass edge */
    background: linear-gradient(145deg,
      rgba(255,255,255,0.82) 0%,
      rgba(200,205,215,0.28) 45%,
      rgba(255,255,255,0.65) 100%
    );
    padding: 1px;
    border-radius: 23px;
    box-shadow:
      0 8px 32px rgba(0,0,0,0.13),
      0 2px 6px  rgba(0,0,0,0.07),
      0 0 0 0.5px rgba(255,255,255,0.55);
  }

  #promptlite-container.pl-light #promptlite-panel {
    /* very low opacity so background bleeds through — this is the bubble */
    background: rgba(255,255,255,0.26);
    backdrop-filter: blur(48px) saturate(220%) brightness(1.06);
    -webkit-backdrop-filter: blur(48px) saturate(220%) brightness(1.06);
    border-radius: 22px;
    color: rgba(0,0,0,0.82);
    border: none;
    /* bright top highlight = specular reflection on top edge of bubble */
    box-shadow:
      inset 0 1.5px 0 rgba(255,255,255,0.88),
      inset 0 -1px 0 rgba(0,0,0,0.04);
  }
  #promptlite-container.pl-light .pl-label   { color: rgba(0,0,0,0.32); }
  #promptlite-container.pl-light .pl-savings { color: rgba(0,0,0,0.52); }
  #promptlite-container.pl-light .pl-close   { color: rgba(0,0,0,0.30); }
  #promptlite-container.pl-light .pl-close:hover { color: rgba(0,0,0,0.68); }
  #promptlite-container.pl-light .pl-text {
    background: rgba(255,255,255,0.38);
    border: 0.5px solid rgba(255,255,255,0.70);
    color: rgba(0,0,0,0.82);
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,0.75),
      0 1px 4px rgba(0,0,0,0.06);
    caret-color: rgba(0,0,0,0.6);
  }
  #promptlite-container.pl-light .pl-hint { color: rgba(0,0,0,0.26); }

  /* ── Shared layout ── */
  #promptlite-panel {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif;
    padding: 13px 15px 11px;
    animation: pl-pop-in 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  @keyframes pl-pop-in {
    from { opacity:0; transform: scale(0.94) translateY(8px); }
    to   { opacity:1; transform: scale(1)    translateY(0);   }
  }
  #promptlite-panel .pl-top {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 9px;
  }
  #promptlite-panel .pl-label {
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.10em;
    text-transform: uppercase;
    flex-shrink: 0;
  }
  #promptlite-panel .pl-savings {
    font-size: 11px;
    font-weight: 500;
    letter-spacing: -0.01em;
    flex: 1;
    text-align: center;
  }
  #promptlite-panel .pl-close {
    background: none; border: none; padding: 0;
    width: 18px; height: 18px;
    cursor: pointer; font-size: 17px; line-height: 1;
    display: flex; align-items: center; justify-content: center;
    border-radius: 50%; flex-shrink: 0;
    transition: color 0.12s;
  }
  #promptlite-panel .pl-text {
    font-size: 13.5px;
    line-height: 1.55;
    letter-spacing: -0.01em;
    word-break: break-word;
    padding: 9px 11px;
    border-radius: 12px;
    transition: background 0.12s, border-color 0.12s;
    cursor: pointer;
    min-height: 36px;
  }
  #promptlite-panel .pl-text.pl-applied {
    opacity: 0.55;
    cursor: default;
  }
`;

export function injectStyles(): void {
  if (document.getElementById('promptlite-styles')) return;
  const style = document.createElement('style');
  style.id = 'promptlite-styles';
  style.textContent = PANEL_STYLES;
  document.head.appendChild(style);
}

export function detectDarkMode(anchorEl: HTMLElement): boolean {
  let el: HTMLElement | null = anchorEl;
  while (el && el !== document.body) {
    const bg = getComputedStyle(el).backgroundColor;
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
      const m = bg.match(/\d+/g);
      if (m && m.length >= 3) {
        return (parseInt(m[0])*299 + parseInt(m[1])*587 + parseInt(m[2])*114) / 1000 < 140;
      }
    }
    el = el.parentElement;
  }
  const m = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
  if (m && m.length >= 3) {
    return (parseInt(m[0])*299 + parseInt(m[1])*587 + parseInt(m[2])*114) / 1000 < 140;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}
