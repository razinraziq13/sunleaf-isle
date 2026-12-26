export type QualityPreset = 'Low' | 'Balanced' | 'High';

export interface QualityConfig {
  maxDpr: number;
  bloom: boolean;
  shadowMapSize: number; // 0 disables shadow maps completely
  shadowFrustum: number;
  chunkViewDist: number;
  particleScale: number;
  fogBoost: number;
}

export const QUALITY_PRESETS: Record<QualityPreset, QualityConfig> = {
  Low: {
    maxDpr: 1.0,
    bloom: false,
    shadowMapSize: 0,
    shadowFrustum: 18,
    chunkViewDist: 36,
    particleScale: 0.4,
    fogBoost: 1.35,
  },
  Balanced: {
    maxDpr: 1.5,
    bloom: false,
    shadowMapSize: 1024,
    shadowFrustum: 20,
    chunkViewDist: 42,
    particleScale: 0.55,
    fogBoost: 1.18,
  },
  High: {
    maxDpr: 2.0,
    bloom: true,
    shadowMapSize: 2048,
    shadowFrustum: 28,
    chunkViewDist: 96,
    particleScale: 1.0,
    fogBoost: 1.0,
  },
};

export interface PlatformInfo {
  isAndroid: boolean;
  isTouchDevice: boolean;
  isMobile: boolean;
  defaultQuality: QualityPreset;
}

export function detectPlatform(): PlatformInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isAndroid: false, isTouchDevice: false, isMobile: false, defaultQuality: 'High' };
  }
  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const hasCoarsePointer = typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches;
  const isTouchDevice = hasCoarsePointer || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const isShortScreen = Math.min(window.innerWidth, window.innerHeight) <= 500;
  const isMobile = isAndroid || isMobileUa || (isTouchDevice && isShortScreen);
  return {
    isAndroid,
    isTouchDevice,
    isMobile,
    defaultQuality: isTouchDevice || isMobile ? 'Balanced' : 'High',
  };
}
