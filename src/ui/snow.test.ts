/*
 * [INPUT]: 依赖 snow 的雪堆采样、挖雪、粒子与飘雪推进
 * [OUTPUT]: 验证列宽、沉降上限、底部与雪沿扫雪、粒子和落点
 * [POS]: ui 层雪景的回归门禁，验证 snowLayer.svelte 所依赖的纯函数在边界下行为稳定
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import { describe, expect, it } from "vitest";
import {
  advanceBursts,
  advanceFlakes,
  createFlakes,
  crystalSegments,
  digSnow,
  driftProfile,
  resampleDrift,
  snowField,
  sweepLedge,
  type SnowBurst,
  type SnowFlake,
  type SnowLedge,
} from "./snow";

describe("雪景物理", () => {
  it("按视口宽度重采样雪堆并保留已有起伏", () => {
    const empty = resampleDrift([], 100);
    expect(empty).toHaveLength(Math.ceil(100 / snowField.columnStep) + 1);
    expect(empty.every((value) => value === snowField.driftRest)).toBe(true);

    const source = Array.from({ length: 26 }, (_, index) => index);
    const widened = resampleDrift(source, 200);
    expect(widened).toHaveLength(51);
    expect(widened[0]).toBe(0);
    expect(widened.at(-1)).toBe(25);
  });

  it("雪晶分叉不越出主臂半径", () => {
    const segments = crystalSegments();
    expect(segments).toHaveLength(18);
    const reach = Math.max(
      ...segments.flatMap(([x1, y1, x2, y2]) => [Math.hypot(x1, y1), Math.hypot(x2, y2)]),
    );
    expect(reach).toBeCloseTo(snowField.flakeRadius, 6);
  });

  it("雪面起伏不超过沉降上限", () => {
    for (let index = 0; index < 40; index++) {
      expect(driftProfile(index)).toBeLessThanOrEqual(snowField.driftBaseline + 4);
    }
  });

  it("指针扫过雪面时挖低列并溅起雪粒", () => {
    const drift = Array.from({ length: 60 }, () => 12);
    const result = digSnow(drift, {
      fromX: 104,
      fromY: 890,
      toX: 152,
      toY: 890,
      baseline: 900,
      pointerVelocity: 1,
      carried: 0,
    });
    const dug = drift.filter((value) => value < 12);
    expect(dug.length).toBeGreaterThan(0);
    expect(result.seeds.length).toBeGreaterThan(0);
    expect(result.carried).toBeLessThan(snowField.burstEmit);
  });

  it("沿雪沿扫动时挖出局部雪槽，并从接触位置溅出雪粒", () => {
    const ledge: SnowLedge = {
      left: 140, top: 220, width: 95, drift: resampleDrift([], 95, () => 4), dirty: false,
    };
    const track = { fromX: 175, fromY: 218, toX: 196, toY: 218, pointerVelocity: 1 };

    const result = sweepLedge(ledge, track, 0, 800);

    expect(ledge.dirty).toBe(true);
    expect(ledge.drift[0]).toBe(4);
    expect(ledge.drift[11]).toBe(0);
    expect(ledge.drift.at(-1)).toBe(4);
    expect(result.seeds.length).toBeGreaterThan(0);
    expect(result.seeds.every((seed) => seed.x > 140 && seed.height === 584)).toBe(true);
  });

  it("雪沿下方的卡片正文保持干净，纵向划过雪沿仍会扫落积雪", () => {
    const ledge: SnowLedge = {
      left: 140, top: 220, width: 95, drift: resampleDrift([], 95, () => 4), dirty: false,
    };
    const track = { fromX: 188, fromY: 232, toX: 188, toY: 250, pointerVelocity: 0 };

    expect(sweepLedge(ledge, track, 0, 800).dug).toBe(false);
    expect(ledge.dirty).toBe(false);
    expect(sweepLedge(ledge, { ...track, toY: 200 }, 0, 800).dug).toBe(true);
  });

  it("飞溅粒子寿命耗尽后移除", () => {
    const bursts: SnowBurst[] = [
      { x: 10, height: 400, vx: 0, vy: 0, radius: 1, life: 0.1, angle: 0 },
    ];
    advanceBursts(bursts, 0.2, [12]);
    expect(bursts).toHaveLength(0);
  });

  it("雪花落到雪面时沉降并回收到视口上方", () => {
    const drift = Array.from({ length: 60 }, () => 1);
    const flakes = createFlakes(200, 800);
    flakes[0] = { ...flakes[0], x: 100, y: 900 };
    advanceFlakes(flakes, 0.016, 0, 200, 800, drift);
    expect(flakes[0].y).toBe(-12);
    expect(drift[Math.round(100 / snowField.columnStep)]).toBeGreaterThan(1);
  });

  it("雪花穿过重叠雪沿时只落在最先碰到的一处", () => {
    const ground = resampleDrift([], 200);
    const lower: SnowLedge = {
      left: 30, top: 101, width: 80, drift: resampleDrift([], 80), dirty: false,
    };
    const upper: SnowLedge = {
      ...lower, top: 100, drift: resampleDrift([], 80),
    };
    const flakes: SnowFlake[] = [
      { x: 70, y: 96, scale: 1, angle: 0, spin: 0, phase: 0 },
    ];

    advanceFlakes(flakes, 0.08, 0, 200, 800, ground, [lower, upper]);

    expect(flakes[0].y).toBe(-12);
    expect(upper.drift[10]).toBeGreaterThan(snowField.driftRest);
    expect(upper.dirty).toBe(true);
    expect(lower.dirty).toBe(false);
    expect(ground).toEqual(resampleDrift([], 200));
  });

  it("雪沿下方和卡片间隙里的雪花继续下落", () => {
    const ground = resampleDrift([], 200);
    const ledge: SnowLedge = {
      left: 30, top: 100, width: 80, drift: resampleDrift([], 80), dirty: false,
    };
    const flakes: SnowFlake[] = [
      { x: 70, y: 102, scale: 1, angle: 0, spin: 0, phase: 0 },
      { x: 115, y: 96, scale: 1, angle: 0, spin: 0, phase: 0 },
    ];

    advanceFlakes(flakes, 0.08, 0, 200, 800, ground, [ledge]);

    expect(ledge.dirty).toBe(false);
    expect(flakes[0].y).toBeGreaterThan(102);
    expect(flakes[1].y).toBeGreaterThan(96);
  });
});
