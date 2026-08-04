/**
 * Native haptic feedback — the single biggest "feels native, not web" signal.
 *
 * Safe everywhere: lazily imports @capacitor/haptics, no-ops when the plugin
 * isn't available (web preview, unsupported device) and never throws. Wire these
 * into shared primitives (Button, BottomNavigation, sheets) so tactile feedback
 * is consistent across every screen instead of per-component guards.
 */
import { Capacitor } from '@capacitor/core';

type HapticsModule = typeof import('@capacitor/haptics');

let cached: HapticsModule | null = null;
let unavailable = false;

async function load(): Promise<HapticsModule | null> {
  if (unavailable) return null;
  if (cached) return cached;
  if (!Capacitor.isPluginAvailable('Haptics')) {
    unavailable = true;
    return null;
  }
  try {
    cached = await import('@capacitor/haptics');
    return cached;
  } catch {
    unavailable = true;
    return null;
  }
}

/** Light tap — default for buttons, chips, list rows. */
export async function hapticTap(): Promise<void> {
  const m = await load();
  if (!m) return;
  try {
    await m.Haptics.impact({ style: m.ImpactStyle.Light });
  } catch {
    /* no-op */
  }
}

/** Medium tap — toggles, mode switches, primary confirmations. */
export async function hapticMedium(): Promise<void> {
  const m = await load();
  if (!m) return;
  try {
    await m.Haptics.impact({ style: m.ImpactStyle.Medium });
  } catch {
    /* no-op */
  }
}

/** Selection change — tab bar, segmented controls, pickers. */
export async function hapticSelection(): Promise<void> {
  const m = await load();
  if (!m) return;
  try {
    await m.Haptics.selectionChanged();
  } catch {
    try {
      await m.Haptics.impact({ style: m.ImpactStyle.Light });
    } catch {
      /* no-op */
    }
  }
}

/** Success notification — completed booking, match, payment. */
export async function hapticSuccess(): Promise<void> {
  const m = await load();
  if (!m) return;
  try {
    await m.Haptics.notification({ type: m.NotificationType.Success });
  } catch {
    /* no-op */
  }
}

/** Error notification — failed action, validation block. */
export async function hapticError(): Promise<void> {
  const m = await load();
  if (!m) return;
  try {
    await m.Haptics.notification({ type: m.NotificationType.Error });
  } catch {
    /* no-op */
  }
}

/**
 * Install a single delegated listener that fires a light tap on ANY button-like
 * element press — so every raw `<button>` / `[role="button"]` across the app
 * feels native without per-component wiring. Opt out with `data-haptic="off"`
 * (e.g. components that fire their own selection/notification haptic).
 * Returns a cleanup function. Safe/no-op on non-native.
 */
export function installGlobalTapHaptics(): () => void {
  if (typeof document === 'undefined') return () => {};
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = e.target as Element | null;
    const btn = el?.closest?.(
      'button, [role="button"], a[href], [data-haptic="tap"]',
    ) as HTMLElement | null;
    if (!btn) return;
    if (btn.getAttribute('data-haptic') === 'off') return;
    if (btn.hasAttribute('disabled') || btn.getAttribute('aria-disabled') === 'true') return;
    void hapticTap();
  };
  // Capture phase so stopPropagation on the target can't swallow it.
  document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
  return () => document.removeEventListener('pointerdown', onPointerDown, { capture: true });
}
