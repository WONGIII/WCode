import { useSyncExternalStore } from "react";
import {
  DEFAULT_SEASONAL_EFFECTS_SETTINGS,
  getSeasonalEffectsSettings,
  subscribeSeasonalEffectsSettings,
  type SeasonalEffectsSettings,
} from "@/lib/seasonalEffectsSettings.js";

/** 订阅节日聊天框特效设置；设置页开关与 composer 共享同一份 localStorage 状态。 */
export function useSeasonalEffectsSettings(): SeasonalEffectsSettings {
  return useSyncExternalStore(
    subscribeSeasonalEffectsSettings,
    getSeasonalEffectsSettings,
    () => DEFAULT_SEASONAL_EFFECTS_SETTINGS,
  );
}
