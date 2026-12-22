/*
 * [INPUT]: 无外部依赖，全部为确定性物理与几何计算
 * [OUTPUT]: 导出雪景常量 snowField、雪花/飞溅粒子类型，以及雪堆重采样、沉降、挖雪线、粒子和雪花推进函数
 * [POS]: ui 层雪景的唯一物理与几何真相源；snowLayer.svelte 只负责 canvas 绘制、尺寸和事件生命周期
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

export interface DigInput {
  firstColumn: number;
  lastColumn: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  viewportHeight: number;
  pointerVelocity: number;
  carried: number;
}

/** 每一列雪面的自然起伏高度，作为沉降收敛上限 */
export function driftProfile(index: number): number {
  return snowField.driftBaseline + 2 * Math.cos(index / 9) + 2 * Math.sin(index / 17);
}

/** 视口宽度变化时按列重采样雪堆，保留已有起伏 */
export function resampleDrift(previous: number[], width: number): number[] {
  const count = Math.ceil(width / snowField.columnStep) + 1;
  return Array.from(
    { length: count },
    (_, index) => previous[Math.floor((index * previous.length) / count)] ?? snowField.driftRest,
  );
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
export function depositDrift(drift: number[], column: number, amount = 1): void {
  const start = Math.max(0, column - snowField.driftKernel);
  const end = Math.min(drift.length - 1, column + snowField.driftKernel);
  for (let index = start; index <= end; index++) {
    const ceiling = driftProfile(index);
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

/** 指针扫过底部雪面时挖出凹槽，并按挖出的雪量生成飞溅粒子 */
export function digSnow(drift: number[], input: DigInput): { carried: number; seeds: SnowBurst[] } {
  const { firstColumn, lastColumn, fromX, fromY, toX, toY, viewportHeight, pointerVelocity } = input;
  const { columnStep, pointerSpan, pointerDip, pointerCurve, burstEmit } = snowField;
  const deltaX = toX - fromX;
  const seeds: SnowBurst[] = [];
  let carried = input.carried;
  const start = Math.max(0, firstColumn);
  const end = Math.min(drift.length - 1, lastColumn);
  for (let column = start; column <= end; column++) {
    const progress = deltaX ? Math.max(0, Math.min(1, (column * columnStep - fromX) / deltaX)) : 1;
    const lateral = (column * columnStep - fromX - progress * deltaX) / pointerSpan;
    if (Math.abs(lateral) >= 1) continue;
    const height = viewportHeight - (fromY + progress * (toY - fromY));
    const cut = Math.max(0, height - pointerDip + pointerCurve * lateral ** 2);
    const previous = drift[column];
    if (cut >= previous) continue;
    drift[column] = cut;
    carried += previous - cut;
    while (carried >= burstEmit) {
      carried -= burstEmit;
      seeds.push(createBurst(column * columnStep, previous, pointerVelocity));
    }
  }
  return { carried, seeds };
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

/** 推进飘雪；落到底部雪面时沉降并回收到视口顶部 */
export function advanceFlakes(
  flakes: SnowFlake[],
  dt: number,
  now: number,
  width: number,
  height: number,
  drift: number[],
): void {
  const { columnStep, flakeFall, flakeSway, flakeDrift, flakeDriftCycle } = snowField;
  const driftSpan = flakeDrift * Math.sin(now / flakeDriftCycle);
  for (let index = 0; index < flakes.length; index++) {
    const flake = flakes[index];
    flake.angle += flake.spin * dt;
    flake.phase += dt * 0.9;
    flake.y += dt * flakeFall * flake.scale;
    flake.x = (flake.x + dt * (flakeSway * Math.sin(flake.phase) + driftSpan) + width) % width;
    const column = Math.round(flake.x / columnStep);
    const sink = flake.scale * 0.6;
    const floor = flake.y + 4 * sink;
    if (floor >= height - (drift[column] ?? 0)) {
      depositDrift(drift, column);
      flakes[index] = createFlake(width, -12);
    }
  }
}
