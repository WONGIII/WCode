/* oxlint-disable eslint(max-lines) -- 日期表与 14 套节日配置必须并排维护：拆开会让窗口优先级和配色难以对照。 */
/**
 * 聊天框节日粒子特效的日期与效果配置。
 *
 * 纯 renderer 展示逻辑：不写协议、不落服务端状态，只按本机日期选择一套视觉配置。
 * 规格见 docs/ui/seasonal-composer-effects.md。
 */

export type SeasonalEffectId =
  | "new-year"
  | "spring-festival"
  | "lantern-festival"
  | "valentine"
  | "qingming"
  | "may-day"
  | "dragon-boat"
  | "qixi"
  | "mid-autumn"
  | "national-day"
  | "halloween"
  | "thanksgiving"
  | "christmas"
  | "winter-snow";

export type SeasonalShapeKind =
  | "dot"
  | "flake"
  | "heart"
  | "petal"
  | "leaf"
  | "star"
  | "spark"
  | "lantern"
  | "bat"
  | "confetti"
  | "pumpkin"
  | "rain"
  | "shooting-star";

export type SeasonalMotionKind = "fall" | "rise" | "drift" | "twinkle" | "shooting";

export type SeasonalFrostVariant = "none" | "light" | "full";

export interface SeasonalParticleLayer {
  motion: SeasonalMotionKind;
  shapes: readonly SeasonalShapeKind[];
  colors: readonly string[];
  /** 深色主题下的替换色；缺省沿用 colors。 */
  darkColors?: readonly string[];
  count: number;
  /** 粒子目标尺寸（px）；rain 的 size 表示雨丝长度。 */
  size: readonly [number, number];
  /** 下落/上升速度（px/s）或漂移速度。 */
  speed?: readonly [number, number];
  /** 横向摆动幅度（px）与频率倍率。 */
  sway?: readonly [number, number];
  /** 自转角速度（rad/s）。 */
  spin?: readonly [number, number];
  opacity?: readonly [number, number];
  glow?: boolean;
  area?: "full" | "top" | "bottom";
}

export interface SeasonalFireworkBurstConfig {
  colors: readonly string[];
  darkColors?: readonly string[];
  intervalMs: readonly [number, number];
  sparks: readonly [number, number];
  /** 爆点纵向位置占粒子场高度的比例。 */
  originY?: readonly [number, number];
}

interface SeasonalEffectVisuals {
  fieldLayers: readonly SeasonalParticleLayer[];
  bursts?: SeasonalFireworkBurstConfig;
  /** 中秋在粒子场右上角绘制一轮柔光满月。 */
  moon?: boolean;
  frost: SeasonalFrostVariant;
}

export interface SeasonalEffectDefinition extends SeasonalEffectVisuals {
  id: SeasonalEffectId;
  /** 仅用于排障/预览菜单，不进入 UI 文案。 */
  label: string;
  labelKey: string;
}

type SeasonalDateWindow =
  | {
      kind: "annual";
      from: readonly [number, number];
      to: readonly [number, number];
    }
  | {
      kind: "lunar";
      festival: "spring-festival" | "lantern-festival" | "dragon-boat" | "qixi" | "mid-autumn";
      offsetFrom: number;
      offsetTo: number;
    }
  | {
      kind: "qingming";
      offset: number;
    }
  | {
      kind: "nth-weekday";
      month: number;
      weekday: number;
      nth: number;
      offsetFrom: number;
      offsetTo: number;
    };

interface SeasonalEffectCollection {
  definition: SeasonalEffectDefinition;
  windows: readonly SeasonalDateWindow[];
}

type LunarYearFestivals = {
  /** 正月初一。 */
  springFestival: readonly [number, number];
  dragonBoat: readonly [number, number];
  qixi: readonly [number, number];
  midAutumn: readonly [number, number];
};

/**
 * 农历节日公历日期表（2024–2045）。
 *
 * 春节日期来自 lunardate 的 1900–2100 农历数据；元宵固定为春节 +14 天。
 * 表外年份不猜测闰月，直接不显示对应特效。
 */
const LUNAR_FESTIVALS: Readonly<Record<number, LunarYearFestivals>> = {
  2024: { springFestival: [2, 10], dragonBoat: [6, 10], qixi: [8, 10], midAutumn: [9, 17] },
  2025: { springFestival: [1, 29], dragonBoat: [5, 31], qixi: [8, 29], midAutumn: [10, 6] },
  2026: { springFestival: [2, 17], dragonBoat: [6, 19], qixi: [8, 19], midAutumn: [9, 25] },
  2027: { springFestival: [2, 6], dragonBoat: [6, 9], qixi: [8, 8], midAutumn: [9, 15] },
  2028: { springFestival: [1, 26], dragonBoat: [5, 28], qixi: [8, 26], midAutumn: [10, 3] },
  2029: { springFestival: [2, 13], dragonBoat: [6, 16], qixi: [8, 16], midAutumn: [9, 22] },
  2030: { springFestival: [2, 3], dragonBoat: [6, 5], qixi: [8, 5], midAutumn: [9, 12] },
  2031: { springFestival: [1, 23], dragonBoat: [6, 24], qixi: [8, 24], midAutumn: [10, 1] },
  2032: { springFestival: [2, 11], dragonBoat: [6, 12], qixi: [8, 12], midAutumn: [9, 19] },
  2033: { springFestival: [1, 31], dragonBoat: [6, 1], qixi: [8, 1], midAutumn: [9, 8] },
  2034: { springFestival: [2, 19], dragonBoat: [6, 20], qixi: [8, 20], midAutumn: [9, 27] },
  2035: { springFestival: [2, 8], dragonBoat: [6, 10], qixi: [8, 10], midAutumn: [9, 16] },
  2036: { springFestival: [1, 28], dragonBoat: [5, 30], qixi: [8, 28], midAutumn: [10, 4] },
  2037: { springFestival: [2, 15], dragonBoat: [6, 18], qixi: [8, 17], midAutumn: [9, 24] },
  2038: { springFestival: [2, 4], dragonBoat: [6, 7], qixi: [8, 7], midAutumn: [9, 13] },
  2039: { springFestival: [1, 24], dragonBoat: [5, 27], qixi: [8, 26], midAutumn: [10, 2] },
  2040: { springFestival: [2, 12], dragonBoat: [6, 14], qixi: [8, 14], midAutumn: [9, 20] },
  2041: { springFestival: [2, 1], dragonBoat: [6, 3], qixi: [8, 3], midAutumn: [9, 10] },
  2042: { springFestival: [1, 22], dragonBoat: [6, 22], qixi: [8, 22], midAutumn: [9, 28] },
  2043: { springFestival: [2, 10], dragonBoat: [6, 11], qixi: [8, 11], midAutumn: [9, 17] },
  2044: { springFestival: [1, 30], dragonBoat: [5, 31], qixi: [7, 31], midAutumn: [10, 5] },
  2045: { springFestival: [2, 17], dragonBoat: [6, 19], qixi: [8, 19], midAutumn: [9, 25] },
};

/** 清明公历日期（21 世纪通式 [Y×0.2422+4.81]-[Y/4] 的结果）。 */
const QINGMING_DAYS: Readonly<Record<number, number>> = {
  2024: 4,
  2025: 4,
  2026: 5,
  2027: 5,
  2028: 4,
  2029: 4,
  2030: 5,
  2031: 5,
  2032: 4,
  2033: 4,
  2034: 5,
  2035: 5,
  2036: 4,
  2037: 4,
  2038: 5,
  2039: 5,
  2040: 4,
  2041: 4,
  2042: 4,
  2043: 5,
  2044: 4,
  2045: 4,
};

const LOW_GLOW = true;

const SEASONAL_EFFECT_ENTRIES: readonly SeasonalEffectCollection[] = [
  {
    definition: {
      id: "new-year",
      label: "元旦",
      labelKey: "seasonal.newYear",
      frost: "none",
      fieldLayers: [
        {
          motion: "fall",
          shapes: ["confetti", "confetti", "dot"],
          colors: ["#ffd166", "#ff6b6b", "#ffffff", "#7bdff2", "#ffb4a2"],
          count: 40,
          size: [3.5, 7.5],
          speed: [18, 40],
          sway: [8, 26],
          spin: [-2.6, 2.6],
          opacity: [0.5, 0.95],
        },
        {
          motion: "twinkle",
          shapes: ["dot", "star"],
          colors: ["#ffe9a8", "#ffffff", "#ffd76a"],
          count: 16,
          size: [1, 2.6],
          opacity: [0.25, 0.9],
          glow: LOW_GLOW,
        },
      ],
      bursts: {
        colors: ["#ffd76a", "#ffe9a8", "#ffffff", "#ff8f6b", "#9ad0ff"],
        intervalMs: [900, 1700],
        sparks: [16, 26],
        originY: [0.12, 0.5],
      },
    },
    windows: [{ kind: "annual", from: [12, 31], to: [1, 2] }],
  },
  {
    definition: {
      id: "spring-festival",
      label: "春节",
      labelKey: "seasonal.springFestival",
      frost: "none",
      fieldLayers: [
        {
          motion: "rise",
          shapes: ["lantern"],
          colors: ["#ff5a4f", "#ff7a4d", "#ffc65c"],
          count: 7,
          size: [14, 24],
          speed: [12, 26],
          sway: [6, 16],
          spin: [-0.12, 0.12],
          opacity: [0.65, 0.95],
          glow: LOW_GLOW,
        },
        {
          motion: "rise",
          shapes: ["spark", "dot"],
          colors: ["#ffd76a", "#ffe9b0", "#ff9a5c"],
          count: 30,
          size: [1, 2.6],
          speed: [18, 44],
          sway: [4, 14],
          opacity: [0.35, 0.9],
          glow: LOW_GLOW,
        },
        {
          motion: "fall",
          shapes: ["confetti", "confetti", "dot"],
          colors: ["#ffd166", "#ff6b5a", "#ffe9b0"],
          count: 26,
          size: [2.4, 5],
          speed: [16, 34],
          sway: [8, 22],
          spin: [-2, 2],
          opacity: [0.4, 0.9],
        },
      ],
      bursts: {
        colors: ["#ffd76a", "#ff8a5c", "#ff5a4f", "#ffe9b0"],
        intervalMs: [2400, 4200],
        sparks: [8, 14],
        originY: [0.55, 0.85],
      },
    },
    windows: [{ kind: "lunar", festival: "spring-festival", offsetFrom: -1, offsetTo: 5 }],
  },
  {
    definition: {
      id: "lantern-festival",
      label: "元宵节",
      labelKey: "seasonal.lanternFestival",
      frost: "none",
      fieldLayers: [
        {
          motion: "rise",
          shapes: ["lantern"],
          colors: ["#ffb454", "#ff8a5c", "#ffd76a"],
          count: 9,
          size: [13, 22],
          speed: [12, 26],
          sway: [6, 16],
          spin: [-0.12, 0.12],
          opacity: [0.6, 0.95],
          glow: LOW_GLOW,
        },
        {
          motion: "drift",
          shapes: ["dot", "spark"],
          colors: ["#ffd76a", "#ffe9b0"],
          count: 26,
          size: [1, 2.4],
          speed: [3, 9],
          sway: [8, 22],
          opacity: [0.25, 0.8],
          glow: LOW_GLOW,
        },
        {
          motion: "twinkle",
          shapes: ["star", "dot"],
          colors: ["#ffe9b0", "#ffffff"],
          count: 18,
          size: [1, 2.2],
          opacity: [0.2, 0.85],
          glow: LOW_GLOW,
        },
      ],
    },
    windows: [{ kind: "lunar", festival: "lantern-festival", offsetFrom: -1, offsetTo: 1 }],
  },
  {
    definition: {
      id: "valentine",
      label: "情人节",
      labelKey: "seasonal.valentine",
      frost: "none",
      fieldLayers: [
        {
          motion: "rise",
          shapes: ["heart"],
          colors: ["#ff6f9c", "#ff96b4", "#ffb9cc", "#ffd5e0"],
          count: 18,
          size: [5, 12],
          speed: [12, 28],
          sway: [8, 22],
          spin: [-0.5, 0.5],
          opacity: [0.5, 0.95],
        },
        {
          motion: "fall",
          shapes: ["petal", "heart"],
          colors: ["#ffb9cc", "#ffd5e0", "#ff96b4"],
          count: 12,
          size: [3, 7],
          speed: [8, 20],
          sway: [8, 24],
          spin: [-1.2, 1.2],
          opacity: [0.35, 0.8],
        },
        {
          motion: "twinkle",
          shapes: ["dot"],
          colors: ["#ffd5e0", "#ffffff"],
          count: 22,
          size: [1, 3.4],
          opacity: [0.2, 0.75],
        },
      ],
    },
    windows: [{ kind: "annual", from: [2, 13], to: [2, 15] }],
  },
  {
    definition: {
      id: "qingming",
      label: "清明",
      labelKey: "seasonal.qingming",
      frost: "none",
      fieldLayers: [
        {
          motion: "fall",
          shapes: ["rain"],
          colors: ["#9db9c4", "#b9ccd4"],
          count: 64,
          size: [8, 18],
          speed: [150, 250],
          sway: [0, 6],
          opacity: [0.1, 0.28],
        },
        {
          motion: "fall",
          shapes: ["petal", "leaf"],
          colors: ["#f2e7e2", "#e9d9d2", "#dfe9df"],
          count: 14,
          size: [3, 6],
          speed: [8, 20],
          sway: [10, 26],
          spin: [-1.2, 1.2],
          opacity: [0.3, 0.7],
        },
        {
          motion: "drift",
          shapes: ["dot"],
          colors: ["#c9d8d5", "#e3ece8"],
          count: 16,
          size: [1, 2.6],
          speed: [2, 6],
          sway: [8, 18],
          opacity: [0.08, 0.24],
        },
      ],
    },
    windows: [{ kind: "qingming", offset: 2 }],
  },
  {
    definition: {
      id: "may-day",
      label: "劳动节",
      labelKey: "seasonal.mayDay",
      frost: "none",
      fieldLayers: [
        {
          motion: "fall",
          shapes: ["petal", "petal", "leaf"],
          colors: ["#ff9fb2", "#ffd166", "#fff1d6", "#ffb38a", "#d9c2ff"],
          count: 30,
          size: [3.5, 8],
          speed: [10, 26],
          sway: [10, 30],
          spin: [-1.6, 1.6],
          opacity: [0.45, 0.9],
        },
        {
          motion: "twinkle",
          shapes: ["dot", "spark"],
          colors: ["#ffd166", "#ffffff"],
          count: 18,
          size: [1, 2.8],
          opacity: [0.2, 0.8],
          glow: LOW_GLOW,
        },
      ],
    },
    windows: [{ kind: "annual", from: [5, 1], to: [5, 5] }],
  },
  {
    definition: {
      id: "dragon-boat",
      label: "端午节",
      labelKey: "seasonal.dragonBoat",
      frost: "none",
      fieldLayers: [
        {
          motion: "fall",
          shapes: ["leaf", "leaf", "petal"],
          colors: ["#68b96f", "#8fd18a", "#c6e6a4", "#4f9e63"],
          count: 24,
          size: [4.5, 9],
          speed: [10, 24],
          sway: [8, 24],
          spin: [-1.2, 1.2],
          opacity: [0.4, 0.85],
        },
        {
          motion: "drift",
          shapes: ["spark", "dot"],
          colors: ["#9fe3d0", "#d9f4ea"],
          count: 12,
          size: [1, 2.4],
          speed: [2, 7],
          sway: [6, 16],
          opacity: [0.2, 0.6],
          glow: LOW_GLOW,
        },
        {
          motion: "twinkle",
          shapes: ["dot"],
          colors: ["#ffd76a", "#fff1c9"],
          count: 12,
          size: [0.8, 2],
          opacity: [0.15, 0.6],
        },
      ],
    },
    windows: [{ kind: "lunar", festival: "dragon-boat", offsetFrom: -2, offsetTo: 2 }],
  },
  {
    definition: {
      id: "qixi",
      label: "七夕",
      labelKey: "seasonal.qixi",
      frost: "none",
      fieldLayers: [
        {
          motion: "twinkle",
          shapes: ["star", "dot", "dot"],
          colors: ["#c9a227", "#8f7bd6", "#d98aa8", "#b08cd6"],
          darkColors: ["#fff3c9", "#ddccff", "#ffffff", "#ffd6ea"],
          count: 80,
          size: [1, 3.2],
          opacity: [0.25, 0.95],
          glow: LOW_GLOW,
        },
        {
          motion: "twinkle",
          shapes: ["star"],
          colors: ["#c9a227", "#8f7bd6", "#d98aa8"],
          darkColors: ["#fff3c9", "#ddccff", "#ffffff"],
          count: 10,
          size: [2.6, 4.6],
          opacity: [0.4, 0.95],
          glow: LOW_GLOW,
        },
        {
          motion: "drift",
          shapes: ["spark"],
          colors: ["#9b86d9", "#d98aa8", "#c9a227"],
          darkColors: ["#d8c2ff", "#ffc9e2", "#fff3c9"],
          count: 18,
          size: [1, 2.4],
          speed: [3, 10],
          sway: [10, 26],
          opacity: [0.2, 0.65],
          glow: LOW_GLOW,
        },
        {
          motion: "shooting",
          shapes: ["shooting-star"],
          colors: ["#c9a227", "#9b86d9"],
          darkColors: ["#fff3c9", "#d8c2ff"],
          count: 3,
          size: [1.5, 2.4],
          speed: [150, 230],
          opacity: [0.6, 1],
          glow: LOW_GLOW,
        },
      ],
    },
    windows: [{ kind: "lunar", festival: "qixi", offsetFrom: -1, offsetTo: 1 }],
  },
  {
    definition: {
      id: "mid-autumn",
      label: "中秋节",
      labelKey: "seasonal.midAutumn",
      frost: "none",
      moon: true,
      fieldLayers: [
        {
          motion: "fall",
          shapes: ["petal", "petal", "dot"],
          colors: ["#f6c453", "#ffd98a", "#e8a94c", "#fff0c2"],
          count: 30,
          size: [2, 5.5],
          speed: [8, 20],
          sway: [8, 22],
          spin: [-1.2, 1.2],
          opacity: [0.4, 0.9],
        },
        {
          motion: "twinkle",
          shapes: ["dot", "spark"],
          colors: ["#ffd76a", "#fff0c2"],
          count: 22,
          size: [0.8, 2.4],
          opacity: [0.15, 0.7],
          glow: LOW_GLOW,
        },
      ],
    },
    windows: [{ kind: "lunar", festival: "mid-autumn", offsetFrom: -2, offsetTo: 2 }],
  },
  {
    definition: {
      id: "national-day",
      label: "国庆节",
      labelKey: "seasonal.nationalDay",
      frost: "none",
      fieldLayers: [
        {
          motion: "fall",
          shapes: ["confetti", "confetti", "star"],
          colors: ["#ff5a5a", "#ffd166", "#ffffff", "#ff8f6b"],
          count: 34,
          size: [3, 6],
          speed: [18, 38],
          sway: [8, 24],
          spin: [-2.4, 2.4],
          opacity: [0.45, 0.95],
        },
        {
          motion: "twinkle",
          shapes: ["dot", "star"],
          colors: ["#ffd166", "#ffe9a8", "#ffffff"],
          count: 16,
          size: [1, 2.4],
          opacity: [0.2, 0.85],
          glow: LOW_GLOW,
        },
      ],
      bursts: {
        colors: ["#ff5a5a", "#ffd166", "#ffffff", "#ff8f6b"],
        intervalMs: [800, 1600],
        sparks: [16, 26],
        originY: [0.1, 0.45],
      },
    },
    windows: [{ kind: "annual", from: [10, 1], to: [10, 7] }],
  },
  {
    definition: {
      id: "halloween",
      label: "万圣节",
      labelKey: "seasonal.halloween",
      frost: "none",
      fieldLayers: [
        {
          motion: "drift",
          shapes: ["bat"],
          colors: ["#41304f", "#33253f"],
          darkColors: ["#c9b6ff", "#b79bea"],
          count: 10,
          size: [9, 18],
          speed: [6, 16],
          sway: [10, 26],
          spin: [-0.15, 0.15],
          opacity: [0.55, 0.9],
        },
        {
          motion: "drift",
          shapes: ["pumpkin"],
          colors: ["#ff8a3d", "#ffa552"],
          count: 3,
          size: [12, 18],
          speed: [3, 8],
          sway: [4, 10],
          spin: [-0.2, 0.2],
          opacity: [0.6, 0.9],
          glow: LOW_GLOW,
        },
        {
          motion: "drift",
          shapes: ["spark", "dot"],
          colors: ["#ff9d3c", "#c77dff", "#ffd166"],
          count: 22,
          size: [1, 2.6],
          speed: [4, 12],
          sway: [8, 20],
          opacity: [0.25, 0.8],
          glow: LOW_GLOW,
        },
        {
          motion: "fall",
          shapes: ["leaf"],
          colors: ["#b06a3c", "#8c4f2f", "#d98a4a"],
          count: 12,
          size: [4, 8],
          speed: [10, 22],
          sway: [10, 24],
          spin: [-1.2, 1.2],
          opacity: [0.35, 0.7],
        },
      ],
    },
    windows: [{ kind: "annual", from: [10, 29], to: [11, 1] }],
  },
  {
    definition: {
      id: "thanksgiving",
      label: "感恩节",
      labelKey: "seasonal.thanksgiving",
      frost: "none",
      fieldLayers: [
        {
          motion: "fall",
          shapes: ["leaf", "leaf", "leaf", "petal"],
          colors: ["#e08a3c", "#c96a2b", "#f2b35c", "#a9713c", "#8f5a2a"],
          count: 30,
          size: [4.5, 10],
          speed: [10, 26],
          sway: [10, 26],
          spin: [-1.6, 1.6],
          opacity: [0.45, 0.9],
        },
        {
          motion: "twinkle",
          shapes: ["dot"],
          colors: ["#ffd76a", "#fff0c2"],
          count: 18,
          size: [1, 2.4],
          opacity: [0.15, 0.65],
        },
      ],
    },
    windows: [
      {
        kind: "nth-weekday",
        month: 11,
        weekday: 4,
        nth: 4,
        offsetFrom: -3,
        offsetTo: 3,
      },
    ],
  },
  {
    definition: {
      id: "christmas",
      label: "圣诞节",
      labelKey: "seasonal.christmas",
      frost: "full",
      fieldLayers: [
        {
          motion: "fall",
          shapes: ["dot", "dot", "flake"],
          colors: ["#6fb0e6", "#8cc3ef", "#a9d4f5", "#4f95d4"],
          darkColors: ["#ffffff", "#e6f4ff", "#c7e6ff", "#a9d8ff"],
          count: 48,
          size: [1.1, 3.4],
          speed: [16, 46],
          sway: [6, 20],
          spin: [0, 0.6],
          opacity: [0.3, 0.8],
        },
        {
          motion: "fall",
          shapes: ["flake"],
          colors: ["#5e9fd8", "#82bce9"],
          darkColors: ["#eef9ff", "#cfeaff"],
          count: 5,
          size: [5, 8],
          speed: [9, 22],
          sway: [4, 12],
          spin: [-0.5, 0.5],
          opacity: [0.45, 0.85],
          glow: LOW_GLOW,
        },
        {
          motion: "twinkle",
          shapes: ["dot", "star"],
          colors: ["#ffd98f", "#ffb347", "#ffe9c4", "#9be8b8", "#ff9d9d"],
          count: 24,
          size: [1.2, 2.8],
          opacity: [0.25, 0.95],
          glow: LOW_GLOW,
        },
      ],
    },
    windows: [{ kind: "annual", from: [12, 23], to: [12, 26] }],
  },
  {
    definition: {
      id: "winter-snow",
      label: "冬雪",
      labelKey: "seasonal.winterSnow",
      frost: "full",
      fieldLayers: [
        {
          motion: "fall",
          shapes: ["dot", "dot", "dot", "flake"],
          colors: ["#6fb0e6", "#8cc3ef", "#a9d4f5", "#4f95d4"],
          darkColors: ["#ffffff", "#e6f4ff", "#c7e6ff", "#a9d8ff"],
          count: 66,
          size: [1.1, 3.4],
          speed: [16, 46],
          sway: [6, 20],
          spin: [0, 0.6],
          opacity: [0.3, 0.8],
        },
        {
          motion: "fall",
          shapes: ["flake"],
          colors: ["#5e9fd8", "#82bce9"],
          darkColors: ["#eef9ff", "#cfeaff"],
          count: 7,
          size: [5, 8.5],
          speed: [9, 22],
          sway: [4, 12],
          spin: [-0.5, 0.5],
          opacity: [0.45, 0.85],
          glow: LOW_GLOW,
        },
      ],
    },
    windows: [{ kind: "annual", from: [12, 10], to: [1, 5] }],
  },
];

/** 输入框内部底角的节日小装饰（非积雪节日使用）。 */
export interface SeasonalCornerDecor {
  shapes: readonly SeasonalShapeKind[];
  colors: readonly string[];
  /** 每个底角的装饰数量。 */
  count: number;
  size: readonly [number, number];
  opacity?: readonly [number, number];
  glow?: boolean;
}

export const SEASONAL_CORNER_DECOR: Readonly<
  Partial<Record<SeasonalEffectId, SeasonalCornerDecor>>
> = {
  "new-year": {
    shapes: ["confetti", "star", "dot"],
    colors: ["#ffd166", "#ff6b6b", "#ffffff"],
    count: 4,
    size: [5, 9],
    opacity: [0.5, 0.9],
    glow: true,
  },
  "spring-festival": {
    shapes: ["lantern", "spark", "dot"],
    colors: ["#ff5a4f", "#ffd166", "#ffe9b0"],
    count: 3,
    size: [8, 12],
    opacity: [0.55, 0.9],
    glow: true,
  },
  "lantern-festival": {
    shapes: ["lantern", "dot"],
    colors: ["#ffb454", "#ffd76a"],
    count: 3,
    size: [8, 12],
    opacity: [0.5, 0.85],
    glow: true,
  },
  valentine: {
    shapes: ["heart", "petal", "dot"],
    colors: ["#ff6f9c", "#ffb9cc", "#ffd5e0"],
    count: 4,
    size: [5, 9],
    opacity: [0.45, 0.85],
  },
  qingming: {
    shapes: ["petal", "leaf", "dot"],
    colors: ["#dfe9df", "#f2e7e2", "#b9ccd4"],
    count: 4,
    size: [3.5, 6.5],
    opacity: [0.3, 0.7],
  },
  "may-day": {
    shapes: ["petal", "leaf", "dot"],
    colors: ["#ff9fb2", "#ffd166", "#fff1d6"],
    count: 5,
    size: [3.5, 7.5],
    opacity: [0.4, 0.8],
  },
  "dragon-boat": {
    shapes: ["leaf", "spark", "dot"],
    colors: ["#68b96f", "#9fe3d0", "#c6e6a4"],
    count: 4,
    size: [4.5, 8.5],
    opacity: [0.4, 0.8],
  },
  qixi: {
    shapes: ["star", "spark", "dot"],
    colors: ["#fff3c9", "#ddccff", "#ffd6ea"],
    count: 5,
    size: [2.4, 5.6],
    opacity: [0.35, 0.9],
    glow: true,
  },
  "mid-autumn": {
    shapes: ["petal", "spark", "dot"],
    colors: ["#f6c453", "#ffd98a", "#fff0c2"],
    count: 5,
    size: [2.8, 6.6],
    opacity: [0.4, 0.85],
    glow: true,
  },
  "national-day": {
    shapes: ["star", "confetti", "dot"],
    colors: ["#ff5a5a", "#ffd166", "#ffffff"],
    count: 4,
    size: [5, 9],
    opacity: [0.5, 0.9],
    glow: true,
  },
  halloween: {
    shapes: ["bat", "spark", "pumpkin"],
    colors: ["#ff9d3c", "#c77dff", "#ffd166"],
    count: 3,
    size: [5.5, 10.5],
    opacity: [0.45, 0.8],
    glow: true,
  },
  thanksgiving: {
    shapes: ["leaf", "dot", "spark"],
    colors: ["#e08a3c", "#f2b35c", "#c96a2b"],
    count: 4,
    size: [4.5, 9.5],
    opacity: [0.4, 0.8],
  },
};

export const SEASONAL_EFFECTS: readonly SeasonalEffectDefinition[] = SEASONAL_EFFECT_ENTRIES.map(
  (entry) => entry.definition,
);

const DEFINITIONS_BY_ID = new Map<SeasonalEffectId, SeasonalEffectDefinition>(
  SEASONAL_EFFECT_ENTRIES.map((entry) => [entry.definition.id, entry.definition]),
);

export function isSeasonalEffectId(value: string): value is SeasonalEffectId {
  return DEFINITIONS_BY_ID.has(value as SeasonalEffectId);
}

export function getSeasonalEffect(
  id: SeasonalEffectId | null | undefined,
): SeasonalEffectDefinition | null {
  return id ? (DEFINITIONS_BY_ID.get(id) ?? null) : null;
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function localDate(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day);
}

function isWithin(date: Date, start: Date, end: Date): boolean {
  const time = startOfLocalDay(date).getTime();
  return time >= start.getTime() && time <= end.getTime();
}

function resolveLunarFestival(
  year: number,
  festival: "spring-festival" | "lantern-festival" | "dragon-boat" | "qixi" | "mid-autumn",
): Date | null {
  const entry = LUNAR_FESTIVALS[year];
  if (!entry) return null;
  if (festival === "lantern-festival") {
    return addDays(localDate(year, entry.springFestival[0], entry.springFestival[1]), 14);
  }
  const [month, day] =
    festival === "spring-festival"
      ? entry.springFestival
      : festival === "dragon-boat"
        ? entry.dragonBoat
        : festival === "qixi"
          ? entry.qixi
          : entry.midAutumn;
  return localDate(year, month, day);
}

/**
 * 判断某天是否落在窗口内。
 *
 * 跨年窗口（元旦、冬雪）按「起始年」展开：对 12/31 命中的窗口，结束日期落在次年。
 * 候选年份取前后一年，避免 1 月初需要用上一年的配置。
 */
function matchesWindow(date: Date, window: SeasonalDateWindow): boolean {
  const year = date.getFullYear();

  if (window.kind === "annual") {
    for (let candidate = year - 1; candidate <= year + 1; candidate += 1) {
      const start = localDate(candidate, window.from[0], window.from[1]);
      let end = localDate(candidate, window.to[0], window.to[1]);
      if (end.getTime() < start.getTime()) {
        end = localDate(candidate + 1, window.to[0], window.to[1]);
      }
      if (isWithin(date, start, end)) return true;
    }
    return false;
  }

  if (window.kind === "lunar") {
    for (let candidate = year - 1; candidate <= year + 1; candidate += 1) {
      const festival = resolveLunarFestival(candidate, window.festival);
      if (!festival) continue;
      if (
        isWithin(date, addDays(festival, window.offsetFrom), addDays(festival, window.offsetTo))
      ) {
        return true;
      }
    }
    return false;
  }

  if (window.kind === "qingming") {
    for (let candidate = year - 1; candidate <= year + 1; candidate += 1) {
      const day = QINGMING_DAYS[candidate];
      if (!day) continue;
      const festival = localDate(candidate, 4, day);
      if (isWithin(date, addDays(festival, -window.offset), addDays(festival, window.offset))) {
        return true;
      }
    }
    return false;
  }

  for (let candidate = year - 1; candidate <= year + 1; candidate += 1) {
    const first = localDate(candidate, window.month, 1);
    const offset = (window.weekday - first.getDay() + 7) % 7;
    const festival = addDays(first, offset + (window.nth - 1) * 7);
    if (isWithin(date, addDays(festival, window.offsetFrom), addDays(festival, window.offsetTo))) {
      return true;
    }
  }
  return false;
}

/** 只按日期选择效果；手动指定见外观设置里的 mode。 */
export function resolveSeasonalEffect(date: Date): SeasonalEffectDefinition | null {
  for (const entry of SEASONAL_EFFECT_ENTRIES) {
    if (entry.windows.some((window) => matchesWindow(date, window))) {
      return entry.definition;
    }
  }
  return null;
}
