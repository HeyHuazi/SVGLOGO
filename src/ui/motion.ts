/*
 * [INPUT]: Svelte stores, browser motion preference, WAAPI and CSS.
 * [OUTPUT]: Entrance tokens, reversible transitions, layout motion and replay.
 * [POS]: Shared motion runtime for product surfaces and the development tuner.
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import { get, writable } from "svelte/store";
import type { TransitionConfig } from "svelte/transition";

export const motionDefaults = {
  menu: { duration: 360, opacity: 170, offset: 6, squash: .86, bounce: 1.45, stagger: 0, speed: 1 },
  submenu: { duration: 360, opacity: 170, offset: 8, squash: .88, bounce: 1.45, stagger: 0, speed: 1 },
  panel: { duration: 180, opacity: 80, offset: 8, scale: .94, ratio: .68, stagger: 0, speed: 1 },
  preview: { duration: 540, opacity: 110, offset: 0, scale: .78, damping: 26, stagger: 0, speed: 1 },
  toolbar: { duration: 160, opacity: 140, offset: 3, lag: 30, slide: 10, stagger: 0, speed: 1 },
  tooltip: { duration: 140, opacity: 100, offset: 4, stagger: 0, speed: 1 },
  accordion: { duration: 280, opacity: 140, offset: 6, stagger: 40, speed: 1 },
  list: { duration: 240, opacity: 120, offset: 8, stagger: 30, speed: 1 },
  toast: { duration: 360, opacity: 160, offset: 12, stagger: 0, speed: 1 },
  page: { duration: 240, opacity: 160, offset: 8, stagger: 0, speed: 1 },
};

export type MotionKind = keyof typeof motionDefaults;
type MotionTokens = typeof motionDefaults;
type Direction = "up" | "down" | "left" | "right" | "center";
type Options = { kind: MotionKind; direction?: Direction; origin?: string; index?: number; height?: boolean };
type Tokens = { duration: number; opacity: number; offset: number; stagger: number; speed: number; squash?: number; bounce?: number; scale?: number; ratio?: number; damping?: number; lag?: number; slide?: number };

export const motionTokens = writable<MotionTokens>(structuredClone(motionDefaults));
export const motionRate = writable(1);
export const settleCurve = "cubic-bezier(0.22, 1, 0.36, 1)";
export const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const sampleCount = 40;

export function bezier(progress: number, x1: number, y1: number, x2: number, y2: number) {
  if (progress <= 0 || progress >= 1) return progress;
  const dimension = (t: number, a: number, b: number) =>
    3 * t * (1 - t) * ((1 - t) * a + t * b) + t ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 14; i++) {
    const t = (low + high) / 2;
    if (dimension(t, x1, x2) < progress) low = t;
    else high = t;
  }
  return dimension((low + high) / 2, y1, y2);
}

const panelSpring = [0, .0617, .2047, .3798, .5541, .708, .8325, .9253, .9888, 1.0278, 1.0478, 1.0542, 1.0518, 1.0446, 1.0352, 1.0256, 1.0171, 1.01, 1.0047, 1.0011, 1];
const settle = (t: number) => bezier(t, .22, 1, .36, 1);

export function motionCurve(kind: MotionKind, tokens: Tokens = get(motionTokens)[kind]): number[] {
  return Array.from({ length: sampleCount + 1 }, (_, i) => {
    const t = i / sampleCount;
    if (i === 0 || i === sampleCount) return t;
    if (tokens.bounce !== undefined) return bezier(t, .2, tokens.bounce, .35, 1);
    if (kind === "panel" && tokens.ratio === .68) {
      const index = t * (panelSpring.length - 1);
      const left = Math.floor(index);
      return panelSpring[left] + (panelSpring[left + 1] - panelSpring[left]) * (index - left);
    }
    if (kind === "toast" || kind === "preview" || kind === "panel") {
      const frequency = Math.sqrt(600);
      const ratio = Math.min(.9999, tokens.ratio ?? (tokens.damping ?? 30) / (2 * frequency));
      const oscillation = Math.sqrt(1 - ratio ** 2);
      const time = kind === "panel" ? t * 7 : t * tokens.duration * frequency / 1000;
      return 1 - Math.exp(-ratio * time) *
        (Math.cos(oscillation * time) + ratio / oscillation * Math.sin(oscillation * time));
    }
    return settle(t);
  });
}

function sample(values: number[], t: number) {
  const index = Math.min(1, Math.max(0, t)) * sampleCount;
  const left = Math.floor(index);
  return values[left] + ((values[left + 1] ?? values[left]) - values[left]) * (index - left);
}

function entrance(node: Element, options: Options, exiting: boolean) {
  const { kind, index, height } = options;
  const tokens: Tokens = get(motionTokens)[kind];
  const slow = tokens.speed / get(motionRate);
  const reduce = reducedMotion();
  const structure = height || kind === "accordion";
  const direction = options.direction ?? (kind === "menu" ? "down" : kind === "submenu" ? "right" : kind === "toast" ? "up" : "center");
  const horizontal = direction === "right" || direction === "left";
  const origin = options.origin ?? ({ down:"top center", up:"bottom center", left:"right center", right:"left center", center:"center" })[direction];
  const curve = motionCurve(kind, tokens);
  const duration = (exiting ? (structure ? 200 : kind === "page" ? 120 : 150) : tokens.duration) * slow;
  const fadeTime = (exiting ? duration * .62 : tokens.opacity * slow);
  const staggerStep = kind === "list" ? Math.min(index ?? 0, 8) : 1;
  const delay = exiting || reduce || structure ? 0 : staggerStep * tokens.stagger * slow;
  const nested = structure && kind === "accordion" && node.childElementCount > 0;
  const distance = reduce ? 0 : tokens.offset;
  const startScale = reduce ? 1 : tokens.scale ?? (kind === "toast" || kind === "toolbar" ? .96 : kind === "tooltip" ? .97 : .98);
  const thickness = reduce ? 1 : tokens.squash ?? startScale;
  const cross = reduce ? 1 : kind === "menu" ? .96 : kind === "submenu" ? .98 : startScale;
  const box = structure && node instanceof HTMLElement ? getComputedStyle(node) : undefined;
  const dimensions = box && {
    height: (node as HTMLElement).offsetHeight,
    paddingTop: parseFloat(box.paddingTop),
    paddingBottom: parseFloat(box.paddingBottom),
    marginTop: parseFloat(box.marginTop),
    marginBottom: parseFloat(box.marginBottom),
  };
  const side = direction === "down" || direction === "right" ? -1 : 1;
  const at = (t: number) => {
    const travel = exiting ? 1 - bezier(1 - t, .42, 0, 1, 1) : sample(curve, t);
    const remaining = 1 - travel;
    const x = horizontal ? side * distance * remaining : 0;
    const y = horizontal ? 0 : (kind === "toolbar" ? -1 : side) * distance * remaining;
    const contentDelay = !exiting && structure && !reduce ? (kind === "accordion" ? tokens.stagger : Math.min(index ?? 0, 8) * tokens.stagger) * slow : 0;
    const opacity = exiting
      ? Math.max(0, 1 - (1 - t) * duration / fadeTime)
      : Math.min(1, Math.max(0, (t * duration - contentDelay) / fadeTime));
    return {
      opacity: String(nested && !reduce ? 1 : opacity),
      ...(reduce ? {} : {
        translate: `${x}px ${structure ? 0 : y}px`,
        scale: `${1 - (1 - (horizontal ? thickness : cross)) * remaining} ${1 - (1 - (horizontal ? cross : thickness)) * remaining}`,
        transformOrigin: origin,
        ...(nested ? { "--motion-expand-offset": `-${remaining * distance}px`, "--motion-expand-opacity": String(opacity) } : {}),
        ...(dimensions ? {
          height: `${dimensions.height * travel}px`,
          overflow: "clip",
          paddingTop: `${dimensions.paddingTop * travel}px`,
          paddingBottom: `${dimensions.paddingBottom * travel}px`,
          marginTop: `${dimensions.marginTop * travel}px`,
          marginBottom: `${dimensions.marginBottom * travel}px`,
        } : {}),
      }),
    };
  };
  return { at, duration: reduce ? Math.min(100, fadeTime) : duration, delay };
}

const staggerGroups = new WeakMap<Element, { at: number; count: number }>();
const staggerIndices = new WeakMap<Element, number>();

function entryIndex(node: Element, options: Options) {
  const parent = node.parentElement;
  if (options.index === undefined || !parent || options.kind !== "list") return options.index;
  const assigned = staggerIndices.get(node);
  if (assigned !== undefined) return assigned;
  const now = performance.now();
  const previous = staggerGroups.get(parent);
  const count = previous && now - previous.at < 35 ? previous.count + 1 : 0;
  staggerGroups.set(parent, { at: now, count });
  const index = Math.min(8, count);
  staggerIndices.set(node, index);
  return index;
}

export function enter(node: Element, options: Options, context?: { direction: string }): TransitionConfig {
  const { at, duration, delay } = entrance(node, { ...options, index: entryIndex(node, options) }, context?.direction === "out");
  return { duration, delay, css: (t) => {
    const frame = at(t);
    return Object.entries(frame).map(([name, value]) => `${name.replace(/[A-Z]/g, (part) => `-${part.toLowerCase()}`)}:${value}`).join(";");
  } };
}

const active = new WeakMap<Element, Animation>();

export function play(node: Element, options: Options, exiting = false) {
  const previous = active.get(node);
  const computed = previous ? getComputedStyle(node) : null;
  const current = computed && {
    translate: computed.translate,
    scale: computed.scale,
    opacity: computed.opacity,
    height: computed.height,
    paddingTop: computed.paddingTop,
    paddingBottom: computed.paddingBottom,
    marginTop: computed.marginTop,
    marginBottom: computed.marginBottom,
    "--motion-expand-offset": computed.getPropertyValue("--motion-expand-offset"),
    "--motion-expand-opacity": computed.getPropertyValue("--motion-expand-opacity"),
  };
  previous?.cancel();
  const { at, duration, delay } = entrance(node, options, exiting);
  const baseline = at(exiting ? 1 : 0);
  const readPair = (value: string | undefined, identity: number) => {
    if (!value || value === "none") return [identity, identity];
    const [x, y] = value.split(" ").map(parseFloat);
    return [x, y ?? (identity === 1 ? x : 0)];
  };
  const translateDelta = current && !reducedMotion()
    ? readPair(current.translate, 0).map((v, i) => v - readPair(baseline.translate, 0)[i])
    : [0, 0];
  const scaleDelta = current && !reducedMotion()
    ? readPair(current.scale, 1).map((v, i) => v - readPair(baseline.scale, 1)[i])
    : [0, 0];
  const opacityDelta = current ? Number(current.opacity) - Number(baseline.opacity) : 0;
  const frames: Keyframe[] = Array.from({ length: sampleCount + 1 }, (_, i) => {
    const fraction = i / sampleCount;
    const frame = at(exiting ? 1 - fraction : fraction);
    const remainder = 1 - settle(fraction);
    const adjusted = {
      ...frame,
      opacity: Math.max(0, Math.min(1, Number(frame.opacity) + opacityDelta * remainder)),
    };
    if (!current || reducedMotion()) return adjusted;
    const geometry: Record<string, string> = {};
    const geometricKeys = ["height", "paddingTop", "paddingBottom", "marginTop", "marginBottom", "--motion-expand-offset", "--motion-expand-opacity"] as const;
    for (const key of geometricKeys) {
      const initial = parseFloat(baseline[key] ?? "");
      const animated = parseFloat(frame[key] ?? "");
      const actual = parseFloat(current[key]);
      if ([initial, animated, actual].every(Number.isFinite)) {
        const unit = key === "--motion-expand-opacity" ? "" : "px";
        geometry[key] = `${animated + (actual - initial) * remainder}${unit}`;
      }
    }
    return {
      ...adjusted,
      ...geometry,
      translate: readPair(frame.translate, 0).map((value, index) => `${value + translateDelta[index] * remainder}px`).join(" "),
      scale: readPair(frame.scale, 1).map((value, index) => value + scaleDelta[index] * remainder).join(" "),
    };
  });
  const anim = node.animate(frames, { duration, delay, fill: "both" });
  active.set(node, anim);
  void anim.finished.then(() => {
    if (active.get(node) === anim) {
      if (!exiting) {
        active.delete(node);
        anim.cancel();
      }
    }
  }, () => {});
  return anim;
}

// Svelte schedules removal and focus inertness; WAAPI carries the live interpolated frame across reversals.
export function overlayIn(node: Element, options: Options) {
  return () => {
    const animation = play(node, options);
    const timing = animation.effect?.getComputedTiming();
    return { duration: Number(timing?.endTime ?? 0) };
  };
}

export function overlayOut(node: Element, options: Options) {
  return () => {
    const animation = play(node, options, true);
    return { duration: Number(animation.effect?.getComputedTiming().endTime ?? 0) };
  };
}

const mounted = new Map<Element, Options>();
let selected: Element | undefined;

export function surface(node: HTMLElement | SVGElement, options: Options) {
  let current = options;
  mounted.set(node, current);
  node.setAttribute("data-motion-surface", "");
  if (current.kind === "accordion") node.setAttribute("data-motion-expand", "");
  return {
    update(next: Options) { current = next; mounted.set(node, next); },
    destroy() { mounted.delete(node); active.get(node)?.cancel(); active.delete(node); },
  };
}

export function trackSurface(event: Event) {
  if (event.target instanceof Element) {
    for (let node: Element | null = event.target; node; node = node.parentElement) {
      if (mounted.has(node)) { selected = node; return; }
    }
  }
}

export function replay(kind: MotionKind) {
  const visible = ([node, options]: [Element, Options]) => {
    if (options.kind !== kind || !node.isConnected) return false;
    const rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 &&
      rect.top < window.innerHeight && rect.left < window.innerWidth;
  };
  const entry = selected && mounted.has(selected) && visible([selected, mounted.get(selected)!])
    ? [selected, mounted.get(selected)!] as const
    : [...mounted].reverse().find(visible);
  if (entry) {
    if (kind === "toolbar") toolbarMotion(entry[0] as HTMLElement);
    else play(entry[0], entry[1]);
    return true;
  }
  return false;
}

export function contentMotion(node: HTMLElement) {
  if (reducedMotion()) return;
  const speed = get(motionTokens).menu.speed / get(motionRate);
  const animations = Array.from(node.children, (part, i) => part.animate(
    [{ translate: "-8px 0", opacity: .72 }, { translate: "0 0", opacity: 1 }],
    { delay: (25 + Math.min(i, 7) * 30) * speed, duration: 155 * speed, easing: settleCurve, fill: "backwards" },
  ));
  return { destroy() { for (const animation of animations) animation.cancel(); } };
}

export function toolbarMotion(node: HTMLElement) {
  const tokens = get(motionTokens).toolbar;
  const speed = get(motionRate) * tokens.speed;
  play(node, { kind: "toolbar" });
  if (!reducedMotion()) node.animate([
    { "--motion-toolbar-material": "0" }, { "--motion-toolbar-material": "1" },
  ], { duration: 240 * speed, easing: settleCurve });
  for (const [i, part] of Array.from(node.querySelectorAll("[data-motion-toolbar]")).entries()) {
    const delay = reducedMotion() ? 0 : tokens.lag * speed * (i === 0 ? 2 / 3 : 1);
    const frames = reducedMotion()
      ? [{ opacity: .72 }, { opacity: 1 }]
      : [{ translate: `-${tokens.slide}px 0`, opacity: .72, clipPath: "inset(0 100% 0 0)" },
         { translate: "0 0", opacity: 1, clipPath: "inset(0 0 0 0)" }];
    part.animate(frames, { delay, duration: (reducedMotion() ? 100 : i === 0 ? 260 : 280) * speed, easing: settleCurve, fill: "backwards" });
  }
}

export function toolbar(node: HTMLElement) {
  const registration = surface(node, { kind: "toolbar" });
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) { toolbarMotion(node); observer.disconnect(); }
  });
  observer.observe(node);
  return { destroy() { observer.disconnect(); registration.destroy(); } };
}

export function visibleList(node: HTMLElement, index: number) {
  const registration = surface(node, { kind: "list", index });
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) { play(node, { kind: "list", index }); observer.disconnect(); }
  });
  observer.observe(node);
  return { destroy() { observer.disconnect(); registration.destroy(); } };
}

export function layout(node: HTMLElement, kind: MotionKind = "list") {
  const running = new Map<Element, Animation>();
  const read = () => {
    const top = kind === "toast" ? 0 : window.scrollY + node.scrollTop;
    const left = kind === "toast" ? 0 : window.scrollX + node.scrollLeft;
    return new Map(Array.from(node.children, (child) => {
      const rect = child.getBoundingClientRect();
      return [child, { top: rect.top + top, left: rect.left + left }];
    }));
  };
  let positions = read();
  const snapshot = () => { positions = read(); };
  const observer = new MutationObserver(() => {
    const current = read();
    for (const animation of running.values()) animation.cancel();
    running.clear();
    const next = read();
    const tokens = get(motionTokens)[kind];
    const easing = kind === "toast" ? `linear(${motionCurve(kind, tokens).join(",")})` : settleCurve;
    if (!reducedMotion()) for (const [child, rect] of next) {
      const old = positions.get(child);
      const shown = current.get(child);
      if (!old || !shown) continue;
      const dx = old.left - rect.left + shown.left - rect.left;
      const dy = old.top - rect.top + shown.top - rect.top;
      if (Math.abs(dx) + Math.abs(dy) < .5) continue;
      const animation = child.animate([
        { transform: `translate(${dx}px,${dy}px)`, composite: "add" },
        { transform: "translate(0,0)", composite: "add" },
      ], { duration: tokens.duration * tokens.speed / get(motionRate), easing });
      running.set(child, animation);
      void animation.finished.then(() => {
        if (running.get(child) === animation) running.delete(child);
      }, () => {});
    }
    positions = next;
  });
  observer.observe(node, { childList: true });
  const resize = new ResizeObserver(() => { if (!running.size) snapshot(); });
  resize.observe(node);
  return { destroy() {
    observer.disconnect();
    resize.disconnect();
    for (const animation of running.values()) animation.cancel();
  } };
}
