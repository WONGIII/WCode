import type { SeasonalCornerDecor } from "./seasonalEffects.js";
import { createSeasonalSprite, withAlpha } from "./seasonalSprites.js";

const FRAME_INTERVAL_MS = 1_000 / 30;

/**
 * 非积雪节日的输入框内部角部装饰。
 *
 * 底部两角各摆一小簇主题物（爱心、叶子、灯笼、纸屑…），每个物件做缓慢的
 * 上下左右漂移和轻微旋转；prefers-reduced-motion 下只画一帧静态。
 */
interface DecorRandom {
  (): number;
}

function createRandom(seed: number): DecorRandom {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function pick<T>(values: readonly T[], random: DecorRandom): T {
  return values[Math.floor(random() * values.length)] ?? values[0]!;
}

interface DecorItem {
  sprite: HTMLCanvasElement;
  size: number;
  baseX: number;
  /** 相对输入框底边的 y，负值向上。 */
  baseY: number;
  rotation: number;
  opacity: number;
  driftX: number;
  driftY: number;
  speedX: number;
  speedY: number;
  phaseX: number;
  phaseY: number;
  rotationAmplitude: number;
  rotationSpeed: number;
  rotationPhase: number;
}

function buildItems(
  decor: SeasonalCornerDecor,
  width: number,
  color: string,
  random: DecorRandom,
  spriteCache: Map<string, HTMLCanvasElement>,
): DecorItem[] {
  const items: DecorItem[] = [];
  const addSprite = (
    shape: SeasonalCornerDecor["shapes"][number],
    itemColor: string,
  ): HTMLCanvasElement => {
    const key = `${shape}|${itemColor}|${decor.glow ? 1 : 0}`;
    const cached = spriteCache.get(key);
    if (cached) return cached;
    const sprite = createSeasonalSprite(shape, itemColor, decor.glow === true);
    spriteCache.set(key, sprite);
    return sprite;
  };

  for (const mirror of [false, true]) {
    for (let index = 0; index < decor.count; index += 1) {
      const shape = pick(decor.shapes, random);
      const itemColor = pick(decor.colors, random);
      const [minSize, maxSize] = decor.size;
      const localX = 14 + random() * 78;
      items.push({
        sprite: addSprite(shape, itemColor),
        size: minSize + random() * (maxSize - minSize),
        baseX: mirror ? width - localX : localX,
        baseY: -10 - random() * 48,
        rotation: (random() - 0.5) * 0.9,
        opacity: decor.opacity
          ? decor.opacity[0] + random() * (decor.opacity[1] - decor.opacity[0])
          : 0.4 + random() * 0.4,
        driftX: 1.2 + random() * 2.8,
        driftY: 1.4 + random() * 3,
        speedX: 0.3 + random() * 0.45,
        speedY: 0.26 + random() * 0.4,
        phaseX: random() * Math.PI * 2,
        phaseY: random() * Math.PI * 2,
        rotationAmplitude: 0.03 + random() * 0.08,
        rotationSpeed: 0.2 + random() * 0.35,
        rotationPhase: random() * Math.PI * 2,
      });
    }

    // 主题色小光点，跟着角饰一起缓慢浮动。
    const dotSprite = addSprite("dot", color);
    for (let index = 0; index < 6; index += 1) {
      const localX = 6 + random() * 96;
      items.push({
        sprite: dotSprite,
        size: 0.7 + random() * 1.1,
        baseX: mirror ? width - localX : localX,
        baseY: -4 - random() * 54,
        rotation: 0,
        opacity: 0.12 + random() * 0.12,
        driftX: 1.6 + random() * 2.8,
        driftY: 1.6 + random() * 3,
        speedX: 0.35 + random() * 0.45,
        speedY: 0.3 + random() * 0.4,
        phaseX: random() * Math.PI * 2,
        phaseY: random() * Math.PI * 2,
        rotationAmplitude: 0,
        rotationSpeed: 0,
        rotationPhase: 0,
      });
    }
  }
  return items;
}

function drawHaze(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
): void {
  for (const mirror of [false, true]) {
    ctx.save();
    if (mirror) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    const haze = ctx.createRadialGradient(0, height, 4, 0, height, 130);
    haze.addColorStop(0, withAlpha(color, 0.09));
    haze.addColorStop(0.55, withAlpha(color, 0.035));
    haze.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = haze;
    ctx.fillRect(-10, height - 130, 170, 132);
    ctx.restore();
  }
}

function renderFrame(
  ctx: CanvasRenderingContext2D,
  items: readonly DecorItem[],
  width: number,
  height: number,
  color: string,
  time: number,
): void {
  ctx.clearRect(0, 0, width, height);
  drawHaze(ctx, width, height, color);

  for (const item of items) {
    const x = item.baseX + Math.sin(time * item.speedX + item.phaseX) * item.driftX;
    const y = item.baseY + Math.cos(time * item.speedY + item.phaseY) * item.driftY;
    const rotation =
      item.rotation +
      Math.sin(time * item.rotationSpeed + item.rotationPhase) * item.rotationAmplitude;
    const drawSize = item.size * 2;
    ctx.save();
    ctx.globalAlpha = item.opacity;
    ctx.translate(x, height + y);
    ctx.rotate(rotation);
    ctx.drawImage(item.sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    ctx.restore();
  }
}

/**
 * 启动底角装饰动画；返回停止函数。
 * 该函数只在非积雪节日调用，霜花仍保持静态。
 */
export function startSeasonalInnerDecor(
  canvas: HTMLCanvasElement,
  decor: SeasonalCornerDecor,
  color: string,
): () => void {
  const bounds = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(bounds.width));
  const height = Math.max(1, Math.round(bounds.height));
  const scale = Math.min(globalThis.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return () => {};
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const random = createRandom(width * 97 + height * 31 + 5);
  const spriteCache = new Map<string, HTMLCanvasElement>();
  const items = buildItems(decor, width, color, random, spriteCache);

  const reducedMotion =
    globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  if (reducedMotion) {
    renderFrame(ctx, items, width, height, color, 0);
    return () => {};
  }

  let animationFrameId = 0;
  let lastFrameAt = -FRAME_INTERVAL_MS;
  const startedAt = performance.now();
  const tick = (now: number) => {
    animationFrameId = window.requestAnimationFrame(tick);
    if (now - lastFrameAt < FRAME_INTERVAL_MS) return;
    lastFrameAt = now;
    renderFrame(ctx, items, width, height, color, (now - startedAt) / 1_000);
  };
  animationFrameId = window.requestAnimationFrame(tick);

  return () => {
    window.cancelAnimationFrame(animationFrameId);
  };
}
