import { useEffect, useState } from 'react';

/**
 * Soft-keyboard overlap in CSS pixels (layout viewport bottom vs visualViewport).
 * Works on iOS Safari and Android Chrome/Capacitor WebView when the viewport resizes.
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const update = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setInset(0);
        return;
      }
      const visibleBottom = vv.height + vv.offsetTop;
      const next = Math.max(0, Math.round(window.innerHeight - visibleBottom));
      setInset((prev) => (prev === next ? prev : next));
    };

    update();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    return () => {
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return inset;
}

/** Scroll a focused field into the visible area above the keyboard + sticky chrome. */
export function scrollFieldIntoView(target: EventTarget | null, delayMs = 280): void {
  if (!(target instanceof HTMLElement)) return;
  const el =
    target.matches('input, textarea, select, [contenteditable="true"]')
      ? target
      : (target.closest('input, textarea, select, [contenteditable="true"]') as HTMLElement | null);
  if (!el) return;

  window.setTimeout(() => {
    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  }, delayMs);
}
