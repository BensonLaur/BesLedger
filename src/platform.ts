import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';

// 三种 APK 共用同一份网页资源，以 Android 实际安装 ID 为准，不信任 URL 或本地偏好。
async function detectPlatform() {
  if (Capacitor.getPlatform() !== 'android') return import.meta.env.MODE === 'android' ? 'dev' : 'web';
  try {
    const { id } = await App.getInfo();
    if (id === 'com.bensoftware.besledger') return 'release';
    if (id === 'com.bensoftware.besledger.emulator') return 'emulator';
  } catch {
    // 桥不可用或未知包名时只允许本地记账，不尝试恢复云端凭证。
  }
  return 'dev';
}

export const platform = await detectPlatform();
export const localOnly = platform === 'dev';
export const canReadInbox = platform === 'release' || platform === 'emulator';
export const canAuthorize = platform === 'release' || platform === 'web';
