import { useEffect, useRef, useState } from "react";
import { cn } from "@/components/lib/utils.js";
import {
  getSeasonalEffect,
  isSeasonalEffectId,
  resolveSeasonalEffect,
  SEASONAL_CORNER_DECOR,
  type SeasonalEffectDefinition,
  type SeasonalParticleLayer,
  type SeasonalShapeKind,
} from "./seasonalEffects.js";
import { useSeasonalEffectsSettings } from "@/hooks/useSeasonalEffectsSettings.js";
import { setSeasonalEffectsSettings } from "@/lib/seasonalEffectsSettings.js";
import { paintSeasonalEdge } from "./seasonalEdge.js";
import { paintSeasonalFrost } from "./seasonalFrost.js";
import { startSeasonalInnerDecor } from "./seasonalInnerDecor.js";
import { createSeasonalSprite, withAlpha } from "./seasonalSprites.js";

const FRAME_INTERVAL_MS = 1_000 / 30;
const BURST_LIFE_SECONDS = 1.7;

declare global {
  interface Window {
    __wcodeSeasonalEffectPreview?: (id: string | null) => void;
  }
}

/**
 * 当前应展示的节日效果。
 *
 * 优先读外观设置：总开关关闭时不显示；mode 为具体 effect id 时忽略日期。
 * mode=auto 时按日期窗口选择，每 30 分钟重算一次，跨零点后很快生效。
 * 开发态的 window.__wcodeSeasonalEffectPreview(id) 只是改写同一份设置。
 */
export function useSeasonalComposerEffect(): SeasonalEffectDefinition | null {
  const settings = useSeasonalEffectsSettings();
  const [, refresh] = useState(0);

  useEffect(() => {
    const bump = () => refresh((value) => value + 1);
    const timer = window.setInterval(bump, 30 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__wcodeSeasonalEffectPreview = (id) => {
      if (id && isSeasonalEffectId(id)) {
        setSeasonalEffectsSettings({ enabled: true, mode: id });
      } else {
        setSeasonalEffectsSettings({ mode: "auto" });
      }
    };
    return () => {
      delete window.__wcodeSeasonalEffectPreview;
    };
  }, []);

  if (!settings.enabled) return null;
  if (settings.mode !== "auto") return getSeasonalEffect(settings.mode);
  return resolveSeasonalEffect(new Date());
}

interface LiveParticle {
  shape: SeasonalShapeKind;
  sprite: HTMLCanvasElement | null;
  color: string;
  size: number;
  opacity: number;
  x: number;
  y: number;
  baseX: number;
  speed: number;
  sway: number;
  swayPhase: number;
  swayFrequency: number;
  rotation: number;
  spin: number;
  vx: number;
  vy: number;
  phase: number;
  phaseSpeed: number;
  age: number;
  life: number;
  delay: number;
}

interface RuntimeLayer {
  config: SeasonalParticleLayer;
  particles: LiveParticle[];
}

interface LiveBurstSpark {
  angle: number;
  speed: number;
  color: string;
  size: number;
  lifeScale: number;
}

interface LiveBurst {
  age: number;
  x: number;
  y: number;
  sparks: LiveBurstSpark[];
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickOne<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)] ?? values[0]!;
}

function pickRange(range: readonly [number, number] | undefined): number {
  const [min, max] = range ?? [0, 0];
  return randomBetween(min, max);
}

function isDarkTheme(): boolean {
  return document.documentElement.classList.contains("dark");
}

function paletteFor(layer: SeasonalParticleLayer): readonly string[] {
  return isDarkTheme() && layer.darkColors?.length ? layer.darkColors : layer.colors;
}

function spriteFor(
  cache: Map<string, HTMLCanvasElement>,
  shape: SeasonalShapeKind,
  color: string,
  glow: boolean,
): HTMLCanvasElement {
  const key = `${shape}|${color}|${glow ? 1 : 0}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const sprite = createSeasonalSprite(shape, color, glow);
  cache.set(key, sprite);
  return sprite;
}

function createParticle(
  layer: SeasonalParticleLayer,
  spriteCache: Map<string, HTMLCanvasElement>,
): LiveParticle {
  const shape = pickOne(layer.shapes);
  const color = pickOne(paletteFor(layer));
  return {
    shape,
    sprite: shape === "rain" ? null : spriteFor(spriteCache, shape, color, layer.glow === true),
    color,
    size: pickRange(layer.size),
    opacity: pickRange(layer.opacity ?? [0.4, 0.9]),
    x: 0,
    y: 0,
    baseX: 0,
    speed: 0,
    sway: layer.sway ? pickRange(layer.sway) : 0,
    swayPhase: Math.random() * Math.PI * 2,
    swayFrequency: 0.5 + Math.random() * 0.9,
    rotation: Math.random() * Math.PI * 2,
    spin: layer.spin ? pickRange(layer.spin) : 0,
    vx: 0,
    vy: 0,
    phase: Math.random() * Math.PI * 2,
    phaseSpeed: 0.5 + Math.random() * 1.2,
    age: 0,
    life: 0,
    delay: 0,
  };
}

function positionParticle(
  particle: LiveParticle,
  layer: SeasonalParticleLayer,
  width: number,
  height: number,
  initial: boolean,
): void {
  const area = layer.area ?? "full";
  switch (layer.motion) {
    case "fall": {
      particle.baseX = Math.random() * width;
      particle.x = particle.baseX;
      particle.y = initial ? Math.random() * height : -particle.size * 2;
      particle.speed = pickRange(layer.speed ?? [8, 28]);
      break;
    }
    case "rise": {
      particle.baseX = Math.random() * width;
      particle.x = particle.baseX;
      particle.y = initial ? Math.random() * height : height + particle.size * 2;
      particle.speed = pickRange(layer.speed ?? [8, 28]);
      break;
    }
    case "drift": {
      const speed = pickRange(layer.speed ?? [3, 10]);
      particle.x = Math.random() * width;
      particle.y =
        area === "top"
          ? Math.random() * height * 0.55
          : area === "bottom"
            ? height * 0.45 + Math.random() * height * 0.55
            : Math.random() * height;
      particle.vx = (Math.random() < 0.5 ? -1 : 1) * speed;
      particle.vy = randomBetween(-speed * 0.45, speed * 0.45);
      break;
    }
    case "twinkle": {
      particle.x = Math.random() * width;
      particle.y =
        area === "top"
          ? Math.random() * height * 0.55
          : area === "bottom"
            ? height * 0.45 + Math.random() * height * 0.55
            : Math.random() * height;
      particle.phase = Math.random() * Math.PI * 2;
      particle.phaseSpeed = randomBetween(0.35, 1.15);
      break;
    }
    case "shooting": {
      const angle = randomBetween(0.16, 0.4);
      const speed = pickRange(layer.speed ?? [140, 220]);
      particle.x = randomBetween(-width * 0.12, width * 0.55);
      particle.y = randomBetween(-height * 0.08, height * 0.4);
      particle.vx = Math.cos(angle) * speed;
      particle.vy = Math.sin(angle) * speed;
      particle.life = randomBetween(1.1, 2.1);
      particle.age = 0;
      particle.delay = randomBetween(0.5, 6);
      break;
    }
  }
}

function createRuntimeLayers(
  effect: SeasonalEffectDefinition,
  width: number,
  height: number,
  spriteCache: Map<string, HTMLCanvasElement>,
): RuntimeLayer[] {
  return effect.fieldLayers.map((config) => {
    const particles: LiveParticle[] = [];
    for (let index = 0; index < config.count; index += 1) {
      const particle = createParticle(config, spriteCache);
      positionParticle(particle, config, width, height, true);
      particles.push(particle);
    }
    return { config, particles };
  });
}

function particleAlpha(
  particle: LiveParticle,
  layer: SeasonalParticleLayer,
  height: number,
): number {
  if (layer.motion === "twinkle") {
    return particle.opacity * (0.55 + 0.45 * Math.sin(particle.phase));
  }
  if (layer.motion === "shooting") {
    if (particle.delay > 0) return 0;
    return particle.opacity * Math.sin(Math.min(1, particle.age / particle.life) * Math.PI);
  }
  if (layer.motion === "rise") {
    const enter = Math.min(1, Math.max(0, (height - particle.y) / 26));
    const exit = Math.min(1, Math.max(0, (particle.y + 18) / 26));
    return particle.opacity * enter * exit;
  }
  if (layer.motion === "fall") {
    const enter = Math.min(1, Math.max(0, (particle.y + particle.size * 2) / 26));
    const exit = Math.min(1, Math.max(0, (height - particle.y) / 14));
    return particle.opacity * enter * exit;
  }
  return particle.opacity;
}

function updateParticle(
  particle: LiveParticle,
  layer: SeasonalParticleLayer,
  dt: number,
  time: number,
  width: number,
  height: number,
): void {
  switch (layer.motion) {
    case "fall": {
      particle.y += particle.speed * dt;
      particle.x =
        particle.baseX +
        Math.sin(particle.swayPhase + time * particle.swayFrequency) * particle.sway;
      particle.rotation += particle.spin * dt;
      if (particle.y > height + particle.size * 2) {
        particle.y = -particle.size * 2;
        particle.baseX = Math.random() * width;
      }
      break;
    }
    case "rise": {
      particle.y -= particle.speed * dt;
      particle.x =
        particle.baseX +
        Math.sin(particle.swayPhase + time * particle.swayFrequency) * particle.sway;
      particle.rotation += particle.spin * dt;
      if (particle.y < -particle.size * 2) {
        particle.y = height + particle.size * 2;
        particle.baseX = Math.random() * width;
      }
      break;
    }
    case "drift": {
      particle.x +=
        particle.vx * dt +
        Math.cos(particle.swayPhase + time * particle.swayFrequency) * particle.sway * dt;
      particle.y += particle.vy * dt;
      particle.rotation += particle.spin * dt;
      if (particle.x < -40) particle.x = width + 40;
      if (particle.x > width + 40) particle.x = -40;
      if (particle.y < -40) particle.y = height + 40;
      if (particle.y > height + 40) particle.y = -40;
      break;
    }
    case "twinkle": {
      particle.phase += particle.phaseSpeed * dt;
      break;
    }
    case "shooting": {
      if (particle.delay > 0) {
        particle.delay -= dt;
        break;
      }
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.age > particle.life || particle.x > width + 80 || particle.y > height + 80) {
        const angle = randomBetween(0.16, 0.4);
        const speed = pickRange(layer.speed ?? [140, 220]);
        particle.x = randomBetween(-width * 0.12, width * 0.55);
        particle.y = randomBetween(-height * 0.08, height * 0.4);
        particle.vx = Math.cos(angle) * speed;
        particle.vy = Math.sin(angle) * speed;
        particle.life = randomBetween(1.1, 2.1);
        particle.age = 0;
        particle.delay = randomBetween(2.4, 8);
      }
      break;
    }
  }
}

function drawParticle(
  ctx: CanvasRenderingContext2D,
  particle: LiveParticle,
  layer: SeasonalParticleLayer,
  height: number,
): void {
  const alpha = particleAlpha(particle, layer, height);
  if (alpha <= 0.01) return;
  ctx.globalAlpha = Math.min(1, alpha);

  if (particle.shape === "rain") {
    ctx.strokeStyle = particle.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(particle.x, particle.y);
    ctx.lineTo(particle.x + particle.sway * 0.3, particle.y - particle.size);
    ctx.stroke();
    return;
  }

  if (particle.shape === "shooting-star") {
    const tailX = particle.x - particle.vx * 0.26;
    const tailY = particle.y - particle.vy * 0.26;
    const gradient = ctx.createLinearGradient(tailX, tailY, particle.x, particle.y);
    gradient.addColorStop(0, withAlpha(particle.color, 0));
    gradient.addColorStop(1, withAlpha(particle.color, 0.9));
    ctx.strokeStyle = gradient;
    ctx.lineWidth = particle.size;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(particle.x, particle.y);
    ctx.stroke();
    ctx.fillStyle = withAlpha("#ffffff", 0.95);
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * 0.9, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (!particle.sprite) return;
  const drawSize = particle.size * 2;
  ctx.save();
  ctx.translate(particle.x, particle.y);
  ctx.rotate(particle.rotation);
  ctx.drawImage(particle.sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
  ctx.restore();
}

function drawMoon(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const centerX = width * 0.78;
  const centerY = height * 0.2;
  const radius = Math.min(52, Math.max(20, Math.min(width, height) * 0.16));
  const halo = ctx.createRadialGradient(
    centerX,
    centerY,
    radius * 0.3,
    centerX,
    centerY,
    radius * 3.8,
  );
  halo.addColorStop(0, "rgba(255, 240, 200, 0.28)");
  halo.addColorStop(0.45, "rgba(255, 226, 160, 0.1)");
  halo.addColorStop(1, "rgba(255, 226, 160, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 3.8, 0, Math.PI * 2);
  ctx.fill();

  const core = ctx.createRadialGradient(
    centerX - radius * 0.25,
    centerY - radius * 0.25,
    radius * 0.1,
    centerX,
    centerY,
    radius,
  );
  core.addColorStop(0, "rgba(255, 252, 235, 0.92)");
  core.addColorStop(0.65, "rgba(255, 239, 199, 0.72)");
  core.addColorStop(1, "rgba(255, 226, 160, 0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();
}

function burstPalette(bursts: SeasonalEffectDefinition["bursts"]): readonly string[] {
  if (!bursts) return [];
  return isDarkTheme() && bursts.darkColors?.length ? bursts.darkColors : bursts.colors;
}

function spawnBurst(
  effect: SeasonalEffectDefinition,
  width: number,
  height: number,
  spriteCache: Map<string, HTMLCanvasElement>,
): LiveBurst | null {
  const config = effect.bursts;
  if (!config) return null;
  const colors = burstPalette(config);
  const [minY, maxY] = config.originY ?? [0.12, 0.5];
  const sparkCount = Math.round(randomBetween(config.sparks[0], config.sparks[1]));
  const sparks: LiveBurstSpark[] = Array.from({ length: sparkCount }, () => ({
    angle: Math.random() * Math.PI * 2,
    speed: randomBetween(28, 96),
    color: pickOne(colors),
    size: randomBetween(1.2, 2.7),
    lifeScale: randomBetween(0.75, 1),
  }));
  // 先在非动画帧里建好精灵，避免爆发帧临时建 canvas。
  for (const spark of sparks) spriteFor(spriteCache, "spark", spark.color, true);
  return {
    age: 0,
    x: width * randomBetween(0.12, 0.88),
    y: height * randomBetween(minY, maxY),
    sparks,
  };
}

function drawBurst(
  ctx: CanvasRenderingContext2D,
  burst: LiveBurst,
  spriteCache: Map<string, HTMLCanvasElement>,
): void {
  const elapsed = burst.age;
  const fade = Math.max(0, 1 - elapsed / BURST_LIFE_SECONDS);
  if (fade <= 0) return;

  const flash = Math.max(0, 1 - elapsed / 0.18);
  if (flash > 0) {
    const glow = ctx.createRadialGradient(burst.x, burst.y, 0, burst.x, burst.y, 26);
    glow.addColorStop(0, `rgba(255, 250, 230, ${0.5 * flash})`);
    glow.addColorStop(1, "rgba(255, 250, 230, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(burst.x, burst.y, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const spark of burst.sparks) {
    const life = BURST_LIFE_SECONDS * spark.lifeScale;
    if (elapsed > life) continue;
    const distance = spark.speed * elapsed * (1 - 0.3 * elapsed);
    const x = burst.x + Math.cos(spark.angle) * distance;
    const y = burst.y + Math.sin(spark.angle) * distance + 38 * elapsed * elapsed;
    ctx.globalAlpha = Math.pow(1 - elapsed / life, 1.6) * fade;
    const sprite = spriteFor(spriteCache, "spark", spark.color, true);
    const drawSize = spark.size * 3;
    ctx.drawImage(sprite, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
  }
  ctx.globalAlpha = 1;
}

/** 输入框上方的粒子场。 */
export function SeasonalComposerField({
  effect,
  className,
}: {
  effect: SeasonalEffectDefinition;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return;

    const reducedMotion =
      globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    const spriteCache = new Map<string, HTMLCanvasElement>();
    let width = 0;
    let height = 0;
    let layers: RuntimeLayer[] = [];
    let bursts: LiveBurst[] = [];
    let burstCooldown = 0.4;
    let time = 0;
    let lastFrameAt = -FRAME_INTERVAL_MS;
    let lastNow = 0;
    let animationFrameId = 0;
    let disposed = false;

    const render = () => {
      context.clearRect(0, 0, width, height);
      if (effect.moon) drawMoon(context, width, height);
      for (const burst of bursts) drawBurst(context, burst, spriteCache);
      for (const layer of layers) {
        for (const particle of layer.particles) {
          drawParticle(context, particle, layer.config, height);
        }
      }
      context.globalAlpha = 1;
    };

    const rebuild = () => {
      layers = createRuntimeLayers(effect, width, height, spriteCache);
      bursts = [];
      burstCooldown = 0.4;
      time = 0;
      render();
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(bounds.width));
      const nextHeight = Math.max(1, Math.round(bounds.height));
      const scale = Math.min(globalThis.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(nextWidth * scale);
      const pixelHeight = Math.round(nextHeight * scale);
      if (
        nextWidth === width &&
        nextHeight === height &&
        canvas.width === pixelWidth &&
        canvas.height === pixelHeight
      ) {
        return;
      }
      width = nextWidth;
      height = nextHeight;
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      rebuild();
    };

    const update = (delta: number) => {
      time += delta;
      for (const layer of layers) {
        for (const particle of layer.particles) {
          updateParticle(particle, layer.config, delta, time, width, height);
        }
      }

      const burstConfig = effect.bursts;
      if (burstConfig) {
        burstCooldown -= delta;
        if (burstCooldown <= 0) {
          burstCooldown =
            randomBetween(burstConfig.intervalMs[0], burstConfig.intervalMs[1]) / 1_000;
          const burst = spawnBurst(effect, width, height, spriteCache);
          if (burst) bursts.push(burst);
        }
        for (const burst of bursts) burst.age += delta;
        bursts = bursts.filter((burst) => burst.age < BURST_LIFE_SECONDS);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      animationFrameId = window.requestAnimationFrame(tick);
      if (now - lastFrameAt < FRAME_INTERVAL_MS) return;
      const delta = Math.min(0.05, Math.max(0, (now - lastNow) / 1_000));
      lastNow = now;
      lastFrameAt = now;
      update(delta);
      render();
    };

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(canvas);
    const themeObserver = new MutationObserver(() => {
      spriteCache.clear();
      rebuild();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    resize();

    if (!reducedMotion) {
      lastNow = performance.now();
      animationFrameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      resizeObserver.disconnect();
      themeObserver.disconnect();
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [effect]);

  return (
    <div
      aria-hidden="true"
      data-seasonal-effect={effect.id}
      className={cn("seasonal-field-layer", className)}
    >
      {/* 双层 mask：外层管上下渐隐，内层管左右渐隐，避免 mask-composite 兼容性差异。 */}
      <div className="seasonal-field-inner">
        <div className="seasonal-field-tint" />
        <canvas ref={canvasRef} className="seasonal-field-canvas" />
      </div>
    </div>
  );
}

/** 输入框上沿的积雪/流光层：整体位于输入框上方，不进入输入框内部。 */
export function SeasonalComposerEdge({
  effect,
  className,
}: {
  effect: SeasonalEffectDefinition;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const paint = () => {
      const color =
        getComputedStyle(canvas).getPropertyValue("--seasonal-edge").trim() || "#9cc8f5";
      const material = effect.frost === "full" ? "snow-full" : "snow-light";
      paintSeasonalEdge(canvas, material, color);
    };

    paint();
    const resizeObserver = new ResizeObserver(paint);
    resizeObserver.observe(canvas);
    const themeObserver = new MutationObserver(paint);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      resizeObserver.disconnect();
      themeObserver.disconnect();
    };
  }, [effect]);

  return (
    <div
      aria-hidden="true"
      data-seasonal-effect={effect.id}
      className={cn("seasonal-edge-layer", className)}
    >
      <canvas ref={canvasRef} className="seasonal-edge-canvas" />
    </div>
  );
}

/** 输入框内部的装饰：主题染色/流光 + 底部两角霜花或节日角饰；顶部积雪不进入壳内。 */
export function SeasonalComposerInner({ effect }: { effect: SeasonalEffectDefinition }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cornerDecor = SEASONAL_CORNER_DECOR[effect.id];
  const hasCornerCanvas = effect.frost !== "none" || Boolean(cornerDecor);

  useEffect(() => {
    if (!hasCornerCanvas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const decor = SEASONAL_CORNER_DECOR[effect.id];
    let stopDecorAnimation: (() => void) | null = null;

    const paint = () => {
      stopDecorAnimation?.();
      stopDecorAnimation = null;
      const color =
        getComputedStyle(canvas)
          .getPropertyValue(effect.frost !== "none" ? "--seasonal-frost" : "--seasonal-decor")
          .trim() || "#9cc8f5";
      if (effect.frost !== "none") {
        paintSeasonalFrost(canvas, effect.frost === "full" ? "full" : "light", color);
        return;
      }
      if (decor) {
        // 角饰缓慢上下左右漂浮；霜花保持静态。
        stopDecorAnimation = startSeasonalInnerDecor(canvas, decor, color);
      }
    };

    paint();
    const resizeObserver = new ResizeObserver(paint);
    resizeObserver.observe(canvas);
    const themeObserver = new MutationObserver(paint);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      stopDecorAnimation?.();
      resizeObserver.disconnect();
      themeObserver.disconnect();
    };
  }, [effect, hasCornerCanvas]);

  return (
    <div aria-hidden="true" data-seasonal-effect={effect.id} className="seasonal-shell-layer">
      <div className="seasonal-shell-tint" />
      <div className="seasonal-shell-glow" />
      {hasCornerCanvas ? <canvas ref={canvasRef} className="seasonal-frost-canvas" /> : null}
    </div>
  );
}
