import { withAlpha } from "./seasonalSprites.js";

/**
 * 输入框上沿外侧的积雪带。
 *
 * 只服务冬雪/圣诞：细雪脊正好铺在输入框的直边上，左右端点停在圆角切点之前
 * （距边 CARD_RADIUS），不横向淡出、不包裹圆角。
 */
export type SeasonalEdgeMaterial = "snow-full" | "snow-light";

const CARD_RADIUS = 16;

interface EdgeRandom {
  (): number;
}

function createRandom(seed: number): EdgeRandom {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function ridgeY(x: number, height: number): number {
  return (
    height -
    1.1 +
    Math.sin(x * 0.034 + 0.8) * 1.5 +
    Math.sin(x * 0.089 + 2.2) * 0.8 +
    Math.sin(x * 0.21 + 1.3) * 0.35
  );
}

function bankHeight(x: number, width: number, start: number, end: number): number {
  let height = 1.4 + 1.7 * (0.5 + 0.5 * Math.sin(x * 0.029 + 1.1));
  height += 1 * (0.5 + 0.5 * Math.sin(x * 0.077 + 0.4));
  const humps: readonly [number, number, number][] = [
    [0.16, 26, 2.6],
    [0.4, 34, 3.4],
    [0.62, 28, 2.2],
    [0.84, 30, 3],
  ];
  for (const [center, spread, peak] of humps) {
    const distance = (x - center * width) / spread;
    height += peak * Math.exp(-distance * distance);
  }
  const edgeFade = Math.min(1, (x - start) / 12, (end - x) / 12);
  return Math.max(0, height * Math.max(0, edgeFade));
}

function drawSnowFern(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  angle: number,
  length: number,
  color: string,
  random: EdgeRandom,
  alphaScale: number,
): void {
  let x = startX;
  let y = startY;
  let currentAngle = angle;
  const segments = 7;
  const step = length / segments;
  for (let index = 0; index < segments; index += 1) {
    const progress = index / segments;
    const nextX = x + Math.cos(currentAngle) * step;
    const nextY = y + Math.sin(currentAngle) * step;
    ctx.strokeStyle = withAlpha(color, (0.26 * (1 - progress) + 0.04) * alphaScale);
    ctx.lineWidth = 0.9 * (1 - progress) + 0.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(nextX, nextY);
    ctx.stroke();
    if (index === 2 || index === 4) {
      for (const side of [-1, 1] as const) {
        if (random() < 0.2) continue;
        const branchAngle = currentAngle + side * (0.75 + random() * 0.3);
        const branchLength = step * (0.9 + random() * 0.5);
        ctx.strokeStyle = withAlpha(color, 0.16 * (1 - progress) * alphaScale);
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        ctx.moveTo(nextX, nextY);
        ctx.lineTo(
          nextX + Math.cos(branchAngle) * branchLength,
          nextY + Math.sin(branchAngle) * branchLength,
        );
        ctx.stroke();
      }
    }
    x = nextX;
    y = nextY;
    currentAngle += (random() - 0.5) * 0.1;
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

function drawSnowCap(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
  strength: number,
): void {
  const radius = Math.min(CARD_RADIUS, width / 4);
  const start = radius;
  const end = width - radius;
  if (end - start < 24) return;

  const random = createRandom(width * 91 + 17);
  const top = height;
  const points: { x: number; ridge: number; bank: number }[] = [];
  for (let x = start; x <= end; x += 4) {
    const bank = bankHeight(x, width, start, end) * strength;
    points.push({ x, ridge: ridgeY(x, height), bank: top - bank });
  }

  // 积雪本体：贴着输入框顶边的一层薄雪，端点收薄。
  ctx.beginPath();
  for (const point of points) {
    if (point.x === start) ctx.moveTo(point.x, point.bank);
    else ctx.lineTo(point.x, point.bank);
  }
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const point = points[index];
    if (point) ctx.lineTo(point.x, point.ridge);
  }
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, height - 12, 0, height);
  fill.addColorStop(0, withAlpha(color, 0));
  fill.addColorStop(0.55, withAlpha(color, 0.1 * strength));
  fill.addColorStop(1, withAlpha(color, 0.3 * strength));
  ctx.fillStyle = fill;
  ctx.fill();

  const ridgePath = () => {
    ctx.beginPath();
    for (const point of points) {
      if (point.x === start) ctx.moveTo(point.x, point.ridge);
      else ctx.lineTo(point.x, point.ridge);
    }
  };

  ctx.lineCap = "round";
  ridgePath();
  ctx.strokeStyle = withAlpha(color, 0.1 * strength);
  ctx.lineWidth = 4.6;
  ctx.stroke();
  ridgePath();
  ctx.strokeStyle = withAlpha(color, 0.42 * strength);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ridgePath();
  ctx.strokeStyle = withAlpha(color, 0.62 * strength);
  ctx.lineWidth = 0.6;
  ctx.stroke();

  for (let x = start + 12; x <= end - 12; x += 18) {
    const bank = bankHeight(x, width, start, end) * strength;
    if (bank < 3.6) continue;
    const puff = 1.8 + random() * 2.2;
    ctx.fillStyle = withAlpha("#ffffff", 0.12 * strength);
    ctx.beginPath();
    ctx.ellipse(x, top - bank + puff * 0.4, puff, puff * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.filter = "blur(0.4px)";
  for (const direction of [1, -1] as const) {
    ctx.save();
    ctx.translate(direction === 1 ? 0 : width, 0);
    ctx.scale(direction, 1);
    for (let index = 0; index < 4; index += 1) {
      const x = start + 14 + random() * 104;
      if (x > end - start) break;
      drawSnowFern(
        ctx,
        x,
        ridgeY(x, height) - 0.5,
        -Math.PI / 2 + 0.2 + random() * 0.5,
        (8 + random() * 14) * strength,
        color,
        random,
        strength,
      );
    }
    for (let index = 0; index < 3; index += 1) {
      const x = start + 12 + random() * 100;
      drawCrystalStar(
        ctx,
        x,
        top - 8 - random() * 16,
        1.4 + random() * 2.2,
        color,
        (0.12 + random() * 0.12) * strength,
      );
    }
    ctx.restore();
  }
  ctx.restore();
}

/** 重画输入框上沿积雪；color 来自 CSS 变量 --seasonal-edge（hex）。 */
export function paintSeasonalEdge(
  canvas: HTMLCanvasElement,
  material: SeasonalEdgeMaterial,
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

  ctx.save();
  ctx.filter = "blur(0.3px)";
  drawSnowCap(ctx, width, height, color, material === "snow-full" ? 1 : 0.7);
  ctx.restore();
}
