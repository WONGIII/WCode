import { isSeasonalEffectId, type SeasonalEffectId } from "@/seasonal/seasonalEffects.js";

/**
 * 节日聊天框特效的本地设置。
 *
 * 纯前端展示偏好，不参与会话状态，也不需要跨设备同步，因此存 localStorage。
 * enabled —— 是否启用节日装饰，默认开启
 * mode    —— auto 按节日日期窗口切换；指定 effect id 时一直显示该效果
 */
export type SeasonalEffectsMode = "auto" | SeasonalEffectId;

export interface SeasonalEffectsSettings {
  enabled: boolean;
  mode: SeasonalEffectsMode;
}

const STORAGE_KEY = "wcode:seasonal-effects";

export const DEFAULT_SEASONAL_EFFECTS_SETTINGS: SeasonalEffectsSettings = {
  enabled: true,
  mode: "auto",
};

type Listener = (settings: SeasonalEffectsSettings) => void;

const listeners = new Set<Listener>();
let cached: SeasonalEffectsSettings | null = null;
let storageListenerBound = false;

function readStorage(): SeasonalEffectsSettings {
  if (typeof window === "undefined") {
    return DEFAULT_SEASONAL_EFFECTS_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_SEASONAL_EFFECTS_SETTINGS;
    }
    const parsed = JSON.parse(raw) as { enabled?: unknown; mode?: unknown };
    return {
      // 历史数据缺字段时默认开启；显式 false 才关闭。
      enabled: parsed.enabled !== false,
      mode:
        typeof parsed.mode === "string" && isSeasonalEffectId(parsed.mode) ? parsed.mode : "auto",
    };
  } catch {
    return DEFAULT_SEASONAL_EFFECTS_SETTINGS;
  }
}

function bindStorageSync(): void {
  if (storageListenerBound || typeof window === "undefined") {
    return;
  }
  storageListenerBound = true;
  // 多窗口/多 renderer 时设置页与输入框可能不在同一棵树，storage 事件保证看到同一份值。
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY || event.storageArea !== window.localStorage) {
      return;
    }
    cached = readStorage();
    for (const listener of listeners) {
      listener(cached);
    }
  });
}

export function getSeasonalEffectsSettings(): SeasonalEffectsSettings {
  if (!cached) {
    bindStorageSync();
    cached = readStorage();
  }
  return cached;
}

export function setSeasonalEffectsSettings(
  patch: Partial<SeasonalEffectsSettings>,
): SeasonalEffectsSettings {
  const next: SeasonalEffectsSettings = { ...getSeasonalEffectsSettings(), ...patch };
  cached = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // 写入失败只影响持久化，界面仍按内存值响应。
    }
  }
  for (const listener of listeners) {
    listener(next);
  }
  return next;
}

export function subscribeSeasonalEffectsSettings(listener: Listener): () => void {
  bindStorageSync();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
