import { withAlpha } from "./seasonalSprites.js";

/**
 * 输入框内部的底部两角霜花。
 *
 * 积雪带在输入框上方（seasonalEdge.ts），这里只负责壳内的冰晶：
 * 从底角向上/向内生长的蕨叶、冰晶星与小霜点，全部在底部 90px 内收口，
 * 不接触顶部与输入框上沿，避免和输入框圆角、上沿积雪产生第二道边界。
 */
export type SeasonalFrostIntensity = "light" | "full";

interface FrostRandom {
  (): number;
}

function createRandom(seed: number): FrostRandom {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function drawBranch(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  angle: number,
  length: number,
  color: string,
  random: FrostRandom,
  alphaScale: number,
): void {
  let x = startX;
  let y = startY;
  let currentAngle = angle;
  const segments = 4;
  const step = length / segments;
  for (let index = 0; index < segments; index += 1) {
    const progress = index / segments;
    const nextX = x + Math.cos(currentAngle) * step;
    const nextY = y + Math.sin(currentAngle) * step;
    ctx.strokeStyle = withAlpha(color, (0.22 * (1 - progress) + 0.035) * alphaScale);
    ctx.lineWidth = 0.7 * (1 - progress) + 0.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(nextX, nextY);
    ctx.stroke();
    x = nextX;
    y = nextY;
    currentAngle += (random() - 0.5) * 0.22;
  }
}

function drawFern(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  angle: number,
  length: number,
  color: string,
  random: FrostRandom,
  alphaScale: number,
): void {
  let x = startX;
  let y = startY;
  let currentAngle = angle;
  const segments = 10;
  const step = length / segments;
  const bend = (random() - 0.5) * 0.06;
  for (let index = 0; index < segments; index += 1) {
    const progress = index / segments;
    const nextX = x + Math.cos(currentAngle) * step;
    const nextY = y + Math.sin(currentAngle) * step;
    ctx.strokeStyle = withAlpha(color, (0.3 * (1 - progress) + 0.04) * alphaScale);
    ctx.lineWidth = 1.2 * (1 - progress) + 0.28;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(nextX, nextY);
    ctx.stroke();

    if (index % 2 === 1 && index < segments - 2) {
      for (const side of [-1, 1] as const) {
        if (random() < 0.2) continue;
        drawBranch(
          ctx,
          nextX,
          nextY,
          currentAngle + side * (0.75 + random() * 0.35),
          step * (1.3 + random() * 0.7),
          color,
          random,
          alphaScale,
        );
      }
    }

    x = nextX;
    y = nextY;
    currentAngle += bend + (random() - 0.5) * 0.03;
  }
}

function drawCrystalStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
): void {
  ctx.strokeStyle = withAlpha(color, alpha);
  ctx.lineWidth = 0.55;
  for (let index = 0; index < 6; index += 1) {
    const angle = (index * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    ctx.stroke();
  }
}

/**
 * 贴底冰线：一条连续的细线横贯输入框底边，把底部两角霜花连成一个整体。
 * 局部坐标以输入框底边为 y=0，向上为负。中心段只留极淡的线，冰针集中在两端。
 */
function drawBottomRim(
  ctx: CanvasRenderingContext2D,
  width: number,
  color: string,
  random: FrostRandom,
  alphaScale: number,
): void {
  const path = () => {
    ctx.beginPath();
    for (let x = 0; x <= width; x += 5) {
      const y = -0.5 - Math.abs(Math.sin(x * 0.052 + 1.1)) * 0.8;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  };

  ctx.lineCap = "round";
  path();
  ctx.strokeStyle = withAlpha(color, 0.045 * alphaScale);
  ctx.lineWidth = 3;
  ctx.stroke();
  path();
  ctx.strokeStyle = withAlpha(color, 0.18 * alphaScale);
  ctx.lineWidth = 0.7;
  ctx.stroke();

  for (const origin of [0, width] as const) {
    const direction = origin === 0 ? 1 : -1;
    for (let index = 0; index < 14; index += 1) {
      const x = origin + direction * (2 + random() * 190);
      const height = 1 + random() * 3.2;
      ctx.strokeStyle = withAlpha(color, (0.08 + random() * 0.1) * alphaScale);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, -0.5);
      ctx.lineTo(x + (random() - 0.5) * 1.2, -height);
      ctx.stroke();
    }
    for (let index = 0; index < 8; index += 1) {
      const x = origin + direction * random() * 190;
      ctx.fillStyle = withAlpha(color, (0.04 + random() * 0.05) * alphaScale);
      ctx.beginPath();
      ctx.arc(x, -0.6 - random() * 2.2, 0.4 + random() * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** 霜花沿输入框圆角的收口弧线；让冰晶从圆弧上长出来，而不是从空白处开始。 */
function drawCornerArc(ctx: CanvasRenderingContext2D, color: string, alphaScale: number): void {
  const radius = 15.5;
  ctx.beginPath();
  ctx.arc(radius, -radius, radius, Math.PI / 2, Math.PI);
  ctx.strokeStyle = withAlpha(color, 0.06 * alphaScale);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(radius, -radius, radius, Math.PI / 2, Math.PI);
  ctx.strokeStyle = withAlpha(color, 0.24 * alphaScale);
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

function drawBottomCorner(
  ctx: CanvasRenderingContext2D,
  color: string,
  random: FrostRandom,
  alphaScale: number,
  intensity: SeasonalFrostIntensity,
  width: number,
  height: number,
): void {
  const isFull = intensity === "full";

  // 只在底角附近铺一层几乎看不见的冷雾，让冰晶不是凭空长出来。
  const haze = ctx.createRadialGradient(0, height, 4, 0, height, 150);
  haze.addColorStop(0, withAlpha(color, 0.09 * alphaScale));
  haze.addColorStop(0.55, withAlpha(color, 0.02 * alphaScale));
  haze.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = haze;
  ctx.fillRect(-10, height - 150, 190, 152);

  drawCornerArc(ctx, color, alphaScale);

  const mainFerns = isFull ? 10 : 5;
  for (let index = 0; index < mainFerns; index += 1) {
    const angle = -Math.PI / 2 + 0.1 + (index / mainFerns) * 0.62 + random() * 0.06;
    drawFern(
      ctx,
      3 + random() * 16,
      -1.5 - random() * 5,
      angle,
      (38 + random() * 48) * (isFull ? 1 : 0.72),
      color,
      random,
      alphaScale,
    );
  }

  const edgeFerns = isFull ? 5 : 2;
  for (let index = 0; index < edgeFerns; index += 1) {
    drawFern(
      ctx,
      32 + random() * 56,
      -1,
      -Math.PI / 2 + 0.28 + random() * 0.28,
      (20 + random() * 34) * (isFull ? 1 : 0.72),
      color,
      random,
      alphaScale,
    );
  }

  // 贴住侧边的短蕨，让霜花沿输入框圆角向侧边收口。
  const sideFerns = isFull ? 2 : 1;
  for (let index = 0; index < sideFerns; index += 1) {
    drawFern(
      ctx,
      -1,
      -6 - random() * 30,
      -0.1 - random() * 0.3,
      (18 + random() * 26) * (isFull ? 1 : 0.72),
      color,
      random,
      alphaScale,
    );
  }

  // 根部压在圆角弧线上的短蕨：视觉上从输入框边框长出来。
  const arcRoots = isFull ? 3 : 1;
  const arcRootsSpec: readonly [number, number, number][] = [
    [3, -14, -0.28],
    [8, -8, -0.78],
    [14, -3, -1.18],
  ];
  for (let index = 0; index < arcRoots; index += 1) {
    const spec = arcRootsSpec[index];
    if (!spec) continue;
    drawFern(ctx, spec[0], spec[1], spec[2], 14 + random() * 20, color, random, alphaScale);
  }

  const starCount = isFull ? 7 : 3;
  for (let index = 0; index < starCount; index += 1) {
    drawCrystalStar(
      ctx,
      10 + random() * 74,
      -8 - random() * 44,
      1.6 + random() * 2.8,
      color,
      (0.17 + random() * 0.13) * alphaScale,
    );
  }

  const dotCount = isFull ? 36 : 18;
  for (let index = 0; index < dotCount; index += 1) {
    const x = random() * 104;
    const y = -random() * 68;
    ctx.fillStyle = withAlpha(color, (0.06 + random() * 0.09) * alphaScale);
    ctx.beginPath();
    ctx.arc(x, y, 0.45 + random() * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // 底边冰针只贴着输入框底边，不往上爬。
  const needleCount = isFull ? 22 : 10;
  for (let index = 0; index < needleCount; index += 1) {
    const x = 2 + random() * Math.min(130, width * 0.22);
    const needleHeight = 1.2 + random() * 3;
    ctx.strokeStyle = withAlpha(color, (0.08 + random() * 0.12) * alphaScale);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(x, -0.5);
    ctx.lineTo(x + (random() - 0.5) * 1.6, -needleHeight);
    ctx.stroke();
  }
}

/** 重画底部两角霜花；color 来自 CSS 变量 --seasonal-frost（hex）。 */
export function paintSeasonalFrost(
  canvas: HTMLCanvasElement,
  intensity: SeasonalFrostIntensity,
  color: string,
): void {
  const bounds = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(bounds.width));
  const height = Math.max(1, Math.round(bounds.height));
  const scale = Math.min(globalThis.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = "round";

  const alphaScale = intensity === "full" ? 1 : 0.55;
  const random = createRandom(width * 733 + height * 17 + (intensity === "full" ? 11 : 3));

  // 贴底细冰线固定保留：把左右两角霜花连成一个整体。
  ctx.save();
  ctx.filter = "blur(0.45px)";
  ctx.translate(0, height);
  drawBottomRim(ctx, width, color, random, alphaScale);
  ctx.restore();

  ctx.save();
  ctx.filter = "blur(0.5px)";
  ctx.translate(0, height);
  drawBottomCorner(ctx, color, random, alphaScale, intensity, width, height);
  ctx.restore();

  ctx.save();
  ctx.filter = "blur(0.5px)";
  ctx.translate(width, height);
  ctx.scale(-1, 1);
  drawBottomCorner(ctx, color, random, alphaScale, intensity, width, height);
  ctx.restore();
}
