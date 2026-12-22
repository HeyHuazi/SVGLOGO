/*
 * [INPUT]: 接收视口尺寸、雪沿几何和指针轨迹，无 DOM 依赖
 * [OUTPUT]: 提供雪景常量与雪堆采样、雪沿碰撞、沉降、挖雪和粒子推进
 * [POS]: ui 层的雪景物理，供 snowLayer 和 snowCap 消费
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

export const snowField = {
  columnStep: 4,
  driftHeight: 160,
  driftRest: 1,
  driftBaseline: 12,
  driftGain: 3,
  driftSpread: 3,
  driftKernel: 6,
  ledgeInset: 8,
  ledgeInitialFill: 0.52,
  ledgeInitialVariation: 0.16,
  ledgeDeposit: 0.7,
  pointerReach: 18,
  pointerTravel: 12,
  pointerSpan: 32,
  pointerDip: 14,
  pointerCurve: 24,
  burstCap: 240,
  burstEmit: 3,
  burstDrag: 3,
  burstGravity: 490,
  burstGravityRadius: 115,
  burstRadiusBase: 0.7,
  burstRadiusSpread: 2.7,
  burstLifeBase: 0.32,
  burstLifeSpread: 0.4,
  flakeSpacing: 16,
  flakeCap: 110,
  flakeFall: 37,
  flakeSway: 14,
  flakeDrift: 6,
  flakeDriftCycle: 3500,
  flakeRadius: 7,
  flakeBranch: 5,
  flakeElbow: 3,
  flakeFork: 2,
  flakeStrokeWidth: 1.35,
  flakeAlphaLight: 0.38,
  flakeAlphaDark: 0.46,
  flakeColorLight: "#8297ad",
  flakeColorDark: "#f5faff",
  driftFillLight: "#ffffffed",
  driftFillDark: "#d3e3f1cc",
  driftStrokeLight: "#cad8e5",
  driftStrokeDark: "#ffffff",
  burstFill: "#ffffff",
  burstStrokeLight: "#88a5bf",
  burstStrokeDark: "#e3f1ff",
  frameInterval: 1000 / 30,
  maxDelta: 0.08,
};

export interface SnowFlake {
  x: number;
  y: number;
  scale: number;
  angle: number;
  spin: number;
  phase: number;
}

export interface SnowBurst {
  x: number;
  height: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  angle: number;
}

export interface SnowLedge {
  left: number;
  top: number;
  width: number;
  drift: number[];
  dirty: boolean;
}

export interface SnowSweep {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  pointerVelocity: number;
}

interface DigInput extends SnowSweep {
  baseline: number;
  carried: number;
}

const groundSweep = {
  step: snowField.columnStep,
  span: snowField.pointerSpan,
  dip: snowField.pointerDip,
  curve: snowField.pointerCurve,
  below: Infinity,
};

/** 每一列雪面的自然起伏高度，作为沉降收敛上限 */
export function driftProfile(index: number): number {
  return snowField.driftBaseline + 2 * Math.cos(index / 9) + 2 * Math.sin(index / 17);
}

/** 视口宽度变化时按列重采样雪堆，保留已有起伏 */
export function resampleDrift(
  previous: number[],
  width: number,
  initialHeight: (index: number, count: number) => number = () => snowField.driftRest,
): number[] {
  const count = Math.ceil(width / snowField.columnStep) + 1;
  return Array.from(
    { length: count },
    (_, index) => previous[Math.floor((index * previous.length) / count)] ?? initialHeight(index, count),
  );
}

/** 雪沿在圆角前收细，表面由高低交错的雪堆组成 */
export function ledgeProfile(index: number, count: number): number {
  const progress = index / (count - 1);
  const taper = Math.min(1, progress * 12, (1 - progress) * 12);
  return taper * (5 + 1.4 * Math.sin(progress * 5 * Math.PI) + Math.cos(progress * 9 * Math.PI));
}

/** 六角雪晶的线段集合，坐标以晶体中心为原点；每臂一条主轴加两段分叉 */
export function crystalSegments(): Array<[number, number, number, number]> {
  const { flakeRadius, flakeBranch, flakeElbow, flakeFork } = snowField;
  const segments: Array<[number, number, number, number]> = [];
  for (let arm = 0; arm < 6; arm++) {
    const angle = (arm * Math.PI) / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    segments.push([0, 0, cos * flakeRadius, sin * flakeRadius]);
    segments.push([
      cos * flakeBranch - sin * flakeFork,
      sin * flakeBranch + cos * flakeFork,
      cos * flakeElbow,
      sin * flakeElbow,
    ]);
    segments.push([
      cos * flakeElbow,
      sin * flakeElbow,
      cos * flakeBranch + sin * flakeFork,
      sin * flakeBranch - cos * flakeFork,
    ]);
  }
  return segments;
}

export function createFlake(width: number, y: number): SnowFlake {
  const scale = 0.58 + Math.random() * 0.65;
  return {
    x: Math.random() * width,
    y,
    scale,
    angle: Math.random() * Math.PI,
    spin: Math.random() - 0.5,
    phase: Math.random() * Math.PI * 2,
  };
}

export function createFlakes(width: number, height: number): SnowFlake[] {
  const count = Math.min(snowField.flakeCap, Math.ceil(width / snowField.flakeSpacing));
  return Array.from({ length: count }, () => createFlake(width, Math.random() * height));
}

/** 一片雪花落到雪堆上时，把重量摊到相邻列 */
export function depositDrift(
  drift: number[],
  column: number,
  amount = 1,
  profile: (index: number, count: number) => number = driftProfile,
): void {
  const start = Math.max(0, column - snowField.driftKernel);
  const end = Math.min(drift.length - 1, column + snowField.driftKernel);
  for (let index = start; index <= end; index++) {
    const ceiling = profile(index, drift.length);
    if (ceiling <= 0) continue;
    const weight = Math.exp(-(((column - index) / snowField.driftSpread) ** 2));
    drift[index] += amount * snowField.driftGain * weight * (1 - drift[index] / ceiling);
  }
}

export function createBurst(x: number, height: number, velocity: number): SnowBurst {
  const radius = snowField.burstRadiusBase + Math.random() ** 2 * snowField.burstRadiusSpread;
  return {
    x: x + (Math.random() - 0.5) * snowField.columnStep,
    height,
    vx: velocity * (65 + Math.random() * 145) + (Math.random() - 0.5) * 160,
    vy: 85 + Math.random() * 130 + Math.abs(velocity) * 75,
    radius,
    life: snowField.burstLifeBase + Math.random() * snowField.burstLifeSpread,
    angle: Math.random() * Math.PI,
  };
}

/** 指针扫过雪面时挖出凹槽，并按挖出的雪量生成飞溅粒子 */
export function digSnow(drift: number[], input: DigInput, sweep = groundSweep) {
  const { fromX, fromY, toX, toY, baseline, pointerVelocity } = input;
  const { step, span, dip, curve, below } = sweep;
  const deltaX = toX - fromX;
  const seeds: SnowBurst[] = [];
  let carried = input.carried;
  let dug = false;
  const start = Math.max(0, Math.floor((Math.min(fromX, toX) - span) / step));
  const end = Math.min(drift.length - 1, Math.ceil((Math.max(fromX, toX) + span) / step));
  for (let column = start; column <= end; column++) {
    const x = column * step;
    const progress = deltaX ? Math.max(0, Math.min(1, (x - fromX) / deltaX)) : 1;
    const lateral = (x - fromX - progress * deltaX) / span;
    if (Math.abs(lateral) >= 1) continue;
    const height = baseline - (fromY + progress * (toY - fromY));
    if (height < -below) continue;
    const cut = Math.max(0, height - dip + curve * lateral ** 2);
    const previous = drift[column];
    if (cut >= previous) continue;
    drift[column] = cut;
    dug = true;
    carried += previous - cut;
    while (carried >= snowField.burstEmit) {
      carried -= snowField.burstEmit;
      seeds.push(createBurst(x, previous, pointerVelocity));
    }
  }
  return { carried, seeds, dug };
}

/** 将鼠标轨迹换算到雪沿内。飞出的粒子回到视口坐标 */
export function sweepLedge(ledge: SnowLedge, track: SnowSweep, carried: number, viewportHeight: number) {
  const below = 5;
  const bottom = ledge.top + below;
  const verticalPass = track.fromX === track.toX && Math.min(track.fromY, track.toY) <= bottom;
  const toY = verticalPass ? Math.min(Math.max(track.fromY, track.toY), bottom) : track.toY;
  const result = digSnow(ledge.drift, {
    ...track,
    fromX: track.fromX - ledge.left,
    toX: track.toX - ledge.left,
    toY,
    baseline: ledge.top,
    carried,
  }, {
    step: ledge.width / (ledge.drift.length - 1),
    span: 20,
    dip: 5,
    curve: 14,
    below,
  });
  if (result.dug) ledge.dirty = true;
  for (const burst of result.seeds) {
    burst.x += ledge.left;
    burst.height += viewportHeight - ledge.top;
    burst.radius *= 0.75;
    burst.vy *= 0.65;
  }
  return result;
}

/** 推进飞溅粒子；寿命耗尽或落回雪面的粒子就地移除 */
export function advanceBursts(bursts: SnowBurst[], dt: number, drift: number[]): void {
  const { columnStep, burstDrag, burstGravity, burstGravityRadius } = snowField;
  for (let index = bursts.length - 1; index >= 0; index--) {
    const burst = bursts[index];
    burst.life -= dt;
    burst.vx *= Math.exp((-dt * burstDrag) / burst.radius);
    burst.vy -= dt * (burstGravity + burstGravityRadius * burst.radius);
    burst.x += burst.vx * dt;
    burst.height += burst.vy * dt;
    burst.angle += burst.vx * dt * 0.07;
    if (burst.life <= 0 || burst.height <= (drift[Math.round(burst.x / columnStep)] ?? 0)) {
      bursts.splice(index, 1);
    }
  }
}

/** 雪花向下穿过雪沿时，落向路径上的第一处雪面 */
function landOnLedge(ledges: SnowLedge[], x: number, from: number, to: number): boolean {
  let landing: { ledge: SnowLedge; column: number; y: number } | undefined;
  for (const ledge of ledges) {
    const offset = x - ledge.left;
    if (offset < 0 || offset > ledge.width) continue;
    const column = Math.round((offset / ledge.width) * (ledge.drift.length - 1));
    const y = ledge.top - ledge.drift[column];
    if (from <= y && to >= y && (!landing || y < landing.y)) landing = { ledge, column, y };
  }
  if (!landing) return false;
  const { ledge, column } = landing;
  depositDrift(ledge.drift, column, snowField.ledgeDeposit, ledgeProfile);
  ledge.dirty = true;
  return true;
}

/** 推进飘雪；落到雪沿或底部雪面时回收到视口顶部 */
export function advanceFlakes(
  flakes: SnowFlake[],
  dt: number,
  now: number,
  width: number,
  height: number,
  drift: number[],
  ledges: SnowLedge[] = [],
): void {
  const { columnStep, flakeFall, flakeSway, flakeDrift, flakeDriftCycle } = snowField;
  const driftSpan = flakeDrift * Math.sin(now / flakeDriftCycle);
  for (let index = 0; index < flakes.length; index++) {
    const flake = flakes[index];
    const footOffset = flake.scale * 2.4;
    const previousFoot = flake.y + footOffset;
    flake.angle += flake.spin * dt;
    flake.phase += dt * 0.9;
    flake.y += dt * flakeFall * flake.scale;
    flake.x = (flake.x + dt * (flakeSway * Math.sin(flake.phase) + driftSpan) + width) % width;
    const column = Math.round(flake.x / columnStep);
    const foot = flake.y + footOffset;
    if (landOnLedge(ledges, flake.x, previousFoot, foot)) {
      flakes[index] = createFlake(width, -12);
    } else if (foot >= height - (drift[column] ?? 0)) {
      depositDrift(drift, column);
      flakes[index] = createFlake(width, -12);
    }
  }
}
