import type { SeasonalShapeKind } from "./seasonalEffects.js";

/**
 * 节日粒子精灵的离屏绘制。
 *
 * 与 FloatingParticles 的取法一致：shadowBlur 只在建帧时用一次，动画循环只 drawImage，
 * 避免每帧触发软件栅格化。
 */
export const SEASONAL_SPRITE_SIZE = 48;
const SPRITE_DEVICE_SCALE = 2;
const SPRITE_RADIUS = SEASONAL_SPRITE_SIZE / 2;

function parseHexColor(color: string): readonly [number, number, number] | null {
  const value = color.trim();
  if (!value.startsWith("#")) return null;
  const body = value.slice(1);
  if (body.length === 3) {
    const r = Number.parseInt(`${body[0]}${body[0]}`, 16);
    const g = Number.parseInt(`${body[1]}${body[1]}`, 16);
    const b = Number.parseInt(`${body[2]}${body[2]}`, 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  if (body.length === 6) {
    const r = Number.parseInt(body.slice(0, 2), 16);
    const g = Number.parseInt(body.slice(2, 4), 16);
    const b = Number.parseInt(body.slice(4, 6), 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  return null;
}

export function withAlpha(color: string, alpha: number): string {
  const rgb = parseHexColor(color);
  if (!rgb) return color;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function paintDot(ctx: CanvasRenderingContext2D, color: string): void {
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 21);
  gradient.addColorStop(0, withAlpha("#ffffff", 0.95));
  gradient.addColorStop(0.3, withAlpha(color, 1));
  gradient.addColorStop(0.72, withAlpha(color, 0.5));
  gradient.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
}

function paintSpark(ctx: CanvasRenderingContext2D, color: string): void {
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 21);
  gradient.addColorStop(0, withAlpha("#ffffff", 1));
  gradient.addColorStop(0.22, withAlpha("#ffffff", 0.9));
  gradient.addColorStop(0.42, withAlpha(color, 0.9));
  gradient.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha("#ffffff", 0.8);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(13, 0);
  ctx.moveTo(0, -13);
  ctx.lineTo(0, 13);
  ctx.stroke();
}

function paintFlake(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.strokeStyle = withAlpha(color, 0.95);
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  const armLength = 19;
  for (let index = 0; index < 6; index += 1) {
    const angle = (index * Math.PI) / 3;
    const endX = Math.cos(angle) * armLength;
    const endY = Math.sin(angle) * armLength;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    for (const position of [0.5, 0.76]) {
      const originX = Math.cos(angle) * armLength * position;
      const originY = Math.sin(angle) * armLength * position;
      const branchLength = 7 * (1.15 - position);
      for (const side of [-1, 1]) {
        const branchAngle = angle + side * 0.6;
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(
          originX + Math.cos(branchAngle) * branchLength,
          originY + Math.sin(branchAngle) * branchLength,
        );
        ctx.stroke();
      }
    }
  }
  ctx.fillStyle = withAlpha(color, 0.95);
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function paintHeart(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.beginPath();
  ctx.moveTo(0, 17);
  ctx.bezierCurveTo(-6, 10, -20, 2, -20, -8);
  ctx.bezierCurveTo(-20, -17, -9, -20, 0, -11);
  ctx.bezierCurveTo(9, -20, 20, -17, 20, -8);
  ctx.bezierCurveTo(20, 2, 6, 10, 0, 17);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(-14, -16, 12, 18);
  gradient.addColorStop(0, withAlpha("#ffffff", 0.5));
  gradient.addColorStop(0.32, color);
  gradient.addColorStop(1, withAlpha(color, 0.85));
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.fillStyle = withAlpha("#ffffff", 0.32);
  ctx.beginPath();
  ctx.ellipse(-8, -10, 5, 3.2, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function paintPetal(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.bezierCurveTo(11, -10, 12, 4, 0, 17);
  ctx.bezierCurveTo(-12, 4, -11, -10, 0, -18);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, -18, 0, 17);
  gradient.addColorStop(0, withAlpha("#ffffff", 0.82));
  gradient.addColorStop(0.45, color);
  gradient.addColorStop(1, withAlpha(color, 0.72));
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = withAlpha("#ffffff", 0.26);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(1.5, 2, 0, 11);
  ctx.stroke();
}

function paintLeaf(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.bezierCurveTo(12, -10, 14, 6, 0, 18);
  ctx.bezierCurveTo(-14, 6, -10, -12, 0, -19);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(-8, -16, 8, 16);
  gradient.addColorStop(0, withAlpha("#ffffff", 0.55));
  gradient.addColorStop(0.4, color);
  gradient.addColorStop(1, withAlpha(color, 0.7));
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = withAlpha("#ffffff", 0.22);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.quadraticCurveTo(2, 2, 0, 15);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(0, 23);
  ctx.stroke();
}

function paintStar(ctx: CanvasRenderingContext2D, color: string): void {
  const outer = 20;
  const inner = 8.5;
  ctx.beginPath();
  for (let index = 0; index < 10; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, outer);
  gradient.addColorStop(0, withAlpha("#ffffff", 0.95));
  gradient.addColorStop(0.45, withAlpha(color, 0.95));
  gradient.addColorStop(1, withAlpha(color, 0.55));
  ctx.fillStyle = gradient;
  ctx.fill();
}

function paintLantern(ctx: CanvasRenderingContext2D, color: string): void {
  const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 26);
  halo.addColorStop(0, withAlpha("#ffd76a", 0.28));
  halo.addColorStop(1, withAlpha("#ffd76a", 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();

  const bodyGradient = ctx.createLinearGradient(-13, 0, 13, 0);
  bodyGradient.addColorStop(0, withAlpha(color, 0.88));
  bodyGradient.addColorStop(0.5, withAlpha("#ff7a45", 1));
  bodyGradient.addColorStop(1, withAlpha(color, 0.88));
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.roundRect(-13, -16, 26, 32, 10);
  ctx.fill();

  ctx.strokeStyle = withAlpha("#7a1f1a", 0.3);
  ctx.lineWidth = 1.2;
  for (const x of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.moveTo(x * 0.7, -14);
    ctx.quadraticCurveTo(x * 1.35, 0, x * 0.7, 14);
    ctx.stroke();
  }

  ctx.fillStyle = withAlpha("#e8b34a", 0.95);
  ctx.beginPath();
  ctx.roundRect(-10, -19, 20, 4, 2);
  ctx.roundRect(-10, 15, 20, 3, 1.5);
  ctx.fill();

  ctx.strokeStyle = withAlpha("#e8b34a", 0.9);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.lineTo(0, -23);
  ctx.moveTo(0, 18);
  ctx.lineTo(0, 23);
  ctx.stroke();
}

function paintBat(ctx: CanvasRenderingContext2D, color: string): void {
  const paintWing = (direction: 1 | -1) => {
    ctx.save();
    ctx.scale(direction, 1);
    ctx.beginPath();
    ctx.moveTo(4, -4);
    ctx.bezierCurveTo(12, -12, 20, -12, 24, -6);
    ctx.bezierCurveTo(21, -2, 21, 2, 17, 6);
    ctx.quadraticCurveTo(13, 3, 10, 7);
    ctx.quadraticCurveTo(7, 4, 4, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  ctx.fillStyle = withAlpha(color, 0.95);
  paintWing(1);
  paintWing(-1);

  ctx.beginPath();
  ctx.ellipse(0, 2, 4.6, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, -9, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-3.6, -11);
  ctx.lineTo(-5, -16);
  ctx.lineTo(-1.2, -12.6);
  ctx.closePath();
  ctx.moveTo(3.6, -11);
  ctx.lineTo(5, -16);
  ctx.lineTo(1.2, -12.6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = withAlpha("#ffb347", 0.85);
  ctx.beginPath();
  ctx.arc(-1.7, -9.4, 0.8, 0, Math.PI * 2);
  ctx.arc(1.7, -9.4, 0.8, 0, Math.PI * 2);
  ctx.fill();
}

function paintPumpkin(ctx: CanvasRenderingContext2D, color: string): void {
  const bodyGradient = ctx.createRadialGradient(-7, -8, 3, 0, 2, 24);
  bodyGradient.addColorStop(0, "#ffe0a3");
  bodyGradient.addColorStop(0.45, color);
  bodyGradient.addColorStop(1, "#d9661d");
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.ellipse(0, 2, 18, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = withAlpha("#7a3208", 0.24);
  ctx.lineWidth = 1.3;
  for (const x of [-10, -3.5, 3.5, 10]) {
    ctx.beginPath();
    ctx.moveTo(x * 0.55, -11);
    ctx.quadraticCurveTo(x * 1.35, 2, x * 0.55, 15);
    ctx.stroke();
  }

  ctx.fillStyle = withAlpha("#5a7a2a", 0.95);
  ctx.beginPath();
  ctx.roundRect(-2.4, -20, 4.8, 7, 2);
  ctx.fill();

  ctx.fillStyle = withAlpha("#6b2a08", 0.6);
  ctx.beginPath();
  ctx.moveTo(-9, -3);
  ctx.lineTo(-4.6, -3);
  ctx.lineTo(-6.8, 1);
  ctx.closePath();
  ctx.moveTo(9, -3);
  ctx.lineTo(4.6, -3);
  ctx.lineTo(6.8, 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = withAlpha("#6b2a08", 0.6);
  ctx.lineWidth = 1.6;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-7, 7);
  ctx.lineTo(-3.5, 9.5);
  ctx.lineTo(0, 7);
  ctx.lineTo(3.5, 9.5);
  ctx.lineTo(7, 7);
  ctx.stroke();
}

function paintConfetti(ctx: CanvasRenderingContext2D, color: string): void {
  const gradient = ctx.createLinearGradient(-9, -4, 9, 4);
  gradient.addColorStop(0, withAlpha("#ffffff", 0.75));
  gradient.addColorStop(0.45, color);
  gradient.addColorStop(1, withAlpha(color, 0.8));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(-9, -3.2, 18, 6.4, 2);
  ctx.fill();
  ctx.fillStyle = withAlpha("#ffffff", 0.35);
  ctx.beginPath();
  ctx.roundRect(-7, -2.2, 10, 1.4, 0.7);
  ctx.fill();
}

function paintShape(ctx: CanvasRenderingContext2D, shape: SeasonalShapeKind, color: string): void {
  switch (shape) {
    case "dot":
      paintDot(ctx, color);
      return;
    case "spark":
    case "shooting-star":
      paintSpark(ctx, color);
      return;
    case "flake":
      paintFlake(ctx, color);
      return;
    case "heart":
      paintHeart(ctx, color);
      return;
    case "petal":
      paintPetal(ctx, color);
      return;
    case "leaf":
      paintLeaf(ctx, color);
      return;
    case "star":
      paintStar(ctx, color);
      return;
    case "lantern":
      paintLantern(ctx, color);
      return;
    case "bat":
      paintBat(ctx, color);
      return;
    case "pumpkin":
      paintPumpkin(ctx, color);
      return;
    case "confetti":
      paintConfetti(ctx, color);
      return;
    case "rain":
      // 雨丝在动画帧里按速度直接画线，不走精灵。
      paintDot(ctx, color);
      return;
  }
}

export function createSeasonalSprite(
  shape: SeasonalShapeKind,
  color: string,
  glow: boolean,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SEASONAL_SPRITE_SIZE * SPRITE_DEVICE_SCALE;
  canvas.height = SEASONAL_SPRITE_SIZE * SPRITE_DEVICE_SCALE;
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return canvas;
  context.setTransform(SPRITE_DEVICE_SCALE, 0, 0, SPRITE_DEVICE_SCALE, 0, 0);
  context.translate(SPRITE_RADIUS, SPRITE_RADIUS);
  if (glow) {
    context.shadowColor = withAlpha(color, 0.75);
    context.shadowBlur = 6;
  }
  paintShape(context, shape, color);
  return canvas;
}
