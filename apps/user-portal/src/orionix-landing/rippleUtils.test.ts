import { describe, expect, it } from 'vitest';
import { pickRippleQuality, rippleDpr, textureDrawSize } from './rippleUtils';

describe('textureDrawSize', () => {
  it('keeps 720p hero images as-is', () => {
    expect(textureDrawSize(1280, 720)).toEqual({ width: 1280, height: 720 });
  });

  it('downscales a 4K CMS photo to the GPU cap, preserving aspect', () => {
    expect(textureDrawSize(3840, 2160)).toEqual({ width: 2048, height: 1152 });
  });

  it('handles portrait sources', () => {
    expect(textureDrawSize(2160, 3840)).toEqual({ width: 1152, height: 2048 });
  });
});

describe('pickRippleQuality', () => {
  const desktop = { devicePixelRatio: 1.5, innerWidth: 1440, innerHeight: 900 };

  it('uses medium on a typical desktop', () => {
    expect(pickRippleQuality({ hardwareConcurrency: 8 }, desktop)).toBe('medium');
  });

  it('drops to low on save-data, low memory, retina phones, or coarse pointers', () => {
    expect(
      pickRippleQuality({ hardwareConcurrency: 8, connection: { saveData: true } }, desktop),
    ).toBe('low');
    expect(pickRippleQuality({ hardwareConcurrency: 8, deviceMemory: 4 }, desktop)).toBe('low');
    expect(pickRippleQuality({ hardwareConcurrency: 8 }, { ...desktop, devicePixelRatio: 3 })).toBe(
      'low',
    );
    expect(
      pickRippleQuality(
        { hardwareConcurrency: 8 },
        { ...desktop, matchMedia: () => ({ matches: true }) as MediaQueryList },
      ),
    ).toBe('low');
  });
});

describe('rippleDpr', () => {
  it('caps backing-store resolution so 2x/3x screens do not fill 4K canvases', () => {
    expect(rippleDpr('medium', 2)).toBe(1.25);
    expect(rippleDpr('low', 3)).toBe(1);
    expect(rippleDpr('medium', 1)).toBe(1);
  });
});
