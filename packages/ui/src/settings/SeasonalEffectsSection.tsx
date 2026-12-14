import { useZCodeIntl } from "@/i18n/IntlProvider.js";
import { Switch } from "@/components/ui/switch.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import { useSeasonalEffectsSettings } from "@/hooks/useSeasonalEffectsSettings.js";
import { setSeasonalEffectsSettings } from "@/lib/seasonalEffectsSettings.js";
import { isSeasonalEffectId, SEASONAL_EFFECTS } from "@/seasonal/seasonalEffects.js";
import type { SeasonalEffectsMode } from "@/lib/seasonalEffectsSettings.js";

/**
 * 外观设置里的「聊天框节日特效」区块。
 *
 * 总开关默认开启；关闭后 composer 立即移除粒子、积雪和角饰。
 * 效果选择默认 auto，按节日日期窗口切换；手动指定后一直显示该效果。
 */
export function SeasonalEffectsSection() {
  const { intl } = useZCodeIntl();
  const settings = useSeasonalEffectsSettings();

  return (
    <div className="min-w-0 space-y-3">
      <div>
        <h3 className="text-ui-lg font-semibold text-foreground">
          {intl.formatMessage({ id: "settings.appearance.seasonalEffects.title" })}
        </h3>
        <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
          {intl.formatMessage({ id: "settings.appearance.seasonalEffects.description" })}
        </p>
      </div>
      <SettingsGroupCard>
        <SettingsRow
          label={intl.formatMessage({ id: "settings.appearance.seasonalEffects.enable" })}
          description={intl.formatMessage({
            id: "settings.appearance.seasonalEffects.enableDescription",
          })}
          control={
            <Switch
              data-testid="seasonal-effects-enabled"
              aria-label={intl.formatMessage({
                id: "settings.appearance.seasonalEffects.enable",
              })}
              size="sm"
              checked={settings.enabled}
              onCheckedChange={(checked) => setSeasonalEffectsSettings({ enabled: checked })}
              className="shrink-0"
            />
          }
        />
        <SettingsRow
          label={intl.formatMessage({ id: "settings.appearance.seasonalEffects.mode" })}
          description={intl.formatMessage({
            id: "settings.appearance.seasonalEffects.modeDescription",
          })}
          control={
            <Select
              value={settings.mode}
              disabled={!settings.enabled}
              onValueChange={(value) => {
                const mode: SeasonalEffectsMode =
                  value === "auto" ? "auto" : isSeasonalEffectId(value) ? value : ("auto" as const);
                setSeasonalEffectsSettings({ mode });
              }}
            >
              <SelectTrigger
                data-testid="seasonal-effects-mode"
                size="lg"
                className="w-full"
                aria-label={intl.formatMessage({
                  id: "settings.appearance.seasonalEffects.mode",
                })}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">
                  {intl.formatMessage({
                    id: "settings.appearance.seasonalEffects.modeAuto",
                  })}
                </SelectItem>
                {SEASONAL_EFFECTS.map((effect) => (
                  <SelectItem key={effect.id} value={effect.id}>
                    {intl.formatMessage({ id: effect.labelKey })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />
      </SettingsGroupCard>
    </div>
  );
}
