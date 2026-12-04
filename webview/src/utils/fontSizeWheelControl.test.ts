import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createFontSizeWheelHandler } from './fontSizeWheelControl';
import { getFontSizeLevel, saveFontSizeLevel } from './fontSizePreference';

vi.mock('./fontSizePreference', () => ({
  getFontSizeLevel: vi.fn(() => currentLevel),
  saveFontSizeLevel: vi.fn((level: number) => {
    currentLevel = level;
  }),
}));

let currentLevel = 3;

const makeWheelEvent = (overrides: Partial<WheelEvent> = {}): WheelEvent => ({
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  shiftKey: false,
  deltaX: 0,
  deltaY: 0,
  preventDefault: vi.fn(),
  ...overrides,
} as unknown as WheelEvent);

beforeEach(() => {
  currentLevel = 3;
  vi.clearAllMocks();
});

describe('createFontSizeWheelHandler', () => {
  it('steps the level up on Ctrl+wheel up and cancels page zoom', () => {
    const handler = createFontSizeWheelHandler();
    const event = makeWheelEvent({ ctrlKey: true, deltaY: -100 });

    handler(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(saveFontSizeLevel).toHaveBeenCalledWith(4);
    expect(currentLevel).toBe(4);
  });

  it('steps the level down on Ctrl+wheel down', () => {
    const handler = createFontSizeWheelHandler();
    const event = makeWheelEvent({ ctrlKey: true, deltaY: 100 });

    handler(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(saveFontSizeLevel).toHaveBeenCalledWith(2);
    expect(currentLevel).toBe(2);
  });

  it('ignores plain wheel events without cancelling them', () => {
    const handler = createFontSizeWheelHandler();
    const event = makeWheelEvent({ deltaY: 100 });

    handler(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(saveFontSizeLevel).not.toHaveBeenCalled();
  });

  it('ignores Ctrl+Alt and Ctrl+Meta gestures', () => {
    const handler = createFontSizeWheelHandler();
    const altEvent = makeWheelEvent({ ctrlKey: true, altKey: true, deltaY: -100 });
    const metaEvent = makeWheelEvent({ ctrlKey: true, metaKey: true, deltaY: -100 });

    handler(altEvent);
    handler(metaEvent);

    expect(altEvent.preventDefault).not.toHaveBeenCalled();
    expect(metaEvent.preventDefault).not.toHaveBeenCalled();
    expect(saveFontSizeLevel).not.toHaveBeenCalled();
  });

  it('ignores horizontal-only deltas', () => {
    const handler = createFontSizeWheelHandler();
    const event = makeWheelEvent({ ctrlKey: true, deltaX: 120 });

    handler(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(saveFontSizeLevel).not.toHaveBeenCalled();
  });

  it('accumulates small trackpad deltas until the notch threshold is crossed', () => {
    const handler = createFontSizeWheelHandler();

    handler(makeWheelEvent({ ctrlKey: true, deltaY: -40 }));
    expect(saveFontSizeLevel).not.toHaveBeenCalled();

    handler(makeWheelEvent({ ctrlKey: true, deltaY: -70 }));
    expect(saveFontSizeLevel).toHaveBeenCalledWith(4);
  });

  it('resets accumulation when a non-Ctrl wheel event arrives', () => {
    const handler = createFontSizeWheelHandler();

    handler(makeWheelEvent({ ctrlKey: true, deltaY: -80 }));
    handler(makeWheelEvent({ deltaY: -80 }));
    handler(makeWheelEvent({ ctrlKey: true, deltaY: -80 }));

    expect(saveFontSizeLevel).not.toHaveBeenCalled();
  });

  it('clamps at the level boundaries and still cancels page zoom', () => {
    const handler = createFontSizeWheelHandler();

    currentLevel = 6;
    const zoomInEvent = makeWheelEvent({ ctrlKey: true, deltaY: -100 });
    handler(zoomInEvent);
    expect(getFontSizeLevel).toHaveBeenCalled();
    expect(saveFontSizeLevel).not.toHaveBeenCalled();
    expect(zoomInEvent.preventDefault).toHaveBeenCalled();

    currentLevel = 1;
    const zoomOutEvent = makeWheelEvent({ ctrlKey: true, deltaY: 100 });
    handler(zoomOutEvent);
    expect(saveFontSizeLevel).not.toHaveBeenCalled();
    expect(zoomOutEvent.preventDefault).toHaveBeenCalled();
  });

  it('counts one threshold crossing as a single step', () => {
    const handler = createFontSizeWheelHandler();
    const event = makeWheelEvent({ ctrlKey: true, deltaY: -500 });

    handler(event);

    expect(saveFontSizeLevel).toHaveBeenCalledTimes(1);
    expect(saveFontSizeLevel).toHaveBeenCalledWith(4);
  });
});
