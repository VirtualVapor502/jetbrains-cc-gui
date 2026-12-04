// Ctrl+wheel font-only zoom. Chromium's default Ctrl+wheel action is whole-page
// zoom, which rescales the entire plugin layout; this handler intercepts the
// gesture and maps it onto the discrete font-size levels used by the settings
// panel, so only text size changes (matching the IDE editor's Ctrl+wheel zoom).
import { MAX_FONT_SIZE_LEVEL, MIN_FONT_SIZE_LEVEL } from './fontScale';
import { getFontSizeLevel, saveFontSizeLevel } from './fontSizePreference';

// One mouse-wheel notch reports ~100 delta; trackpads emit many small deltas
// that accumulate until the same threshold is crossed.
const WHEEL_STEP_THRESHOLD = 100;

export function createFontSizeWheelHandler() {
  let accumulatedDelta = 0;

  return (event: WheelEvent): void => {
    if (!event.ctrlKey || event.altKey || event.metaKey || event.deltaY === 0) {
      accumulatedDelta = 0;
      return;
    }
    // Cancel Chromium's whole-page zoom; keep the gesture for font stepping.
    event.preventDefault();

    accumulatedDelta += event.deltaY;
    if (Math.abs(accumulatedDelta) < WHEEL_STEP_THRESHOLD) return;

    // Scroll up = zoom in, scroll down = zoom out (same as IDE editors).
    const direction = accumulatedDelta > 0 ? -1 : 1;
    accumulatedDelta = 0;

    const nextLevel = getFontSizeLevel() + direction;
    if (nextLevel < MIN_FONT_SIZE_LEVEL || nextLevel > MAX_FONT_SIZE_LEVEL) return;
    saveFontSizeLevel(nextLevel);
  };
}

let installed: (() => void) | null = null;

export function installFontSizeWheelControl(target: Window = window): () => void {
  if (installed) return installed;
  const handler = createFontSizeWheelHandler();
  target.addEventListener('wheel', handler, { passive: false });
  const uninstall = () => {
    target.removeEventListener('wheel', handler);
    installed = null;
  };
  installed = uninstall;
  return uninstall;
}
