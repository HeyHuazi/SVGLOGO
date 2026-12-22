<script lang="ts">
  /**
   * [INPUT]: 依赖 @/ui/snow 的雪景常量、雪堆采样、挖雪与粒子推进；依赖浏览器 Canvas 2D、pointermove、resize 与可见性事件
   * [OUTPUT]: 对外提供全屏飘雪与底部积雪层，指针扫过底部雪面时挖出凹槽并溅起雪粒
   * [POS]: ui 层的装饰性雪景层，被根布局挂在页面上方；不拦截指针且尊重减少动效偏好，不持有业务状态
   * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
   */
  import { onMount } from "svelte";
  import {
    advanceBursts,
    advanceFlakes,
    createFlakes,
    crystalSegments,
    digSnow,
    resampleDrift,
    snowField,
    type SnowBurst,
    type SnowFlake,
  } from "@/ui/snow";

  let flakeCanvas: HTMLCanvasElement | undefined;
  let driftCanvas: HTMLCanvasElement | undefined;

  onMount(() => {
    if (!flakeCanvas || !driftCanvas) return;
    const flakeElement = flakeCanvas;
    const driftElement = driftCanvas;
    const flakeSurface = flakeElement.getContext("2d");
    const driftSurface = driftElement.getContext("2d");
    if (!flakeSurface || !driftSurface) return;
    const flakeCtx: CanvasRenderingContext2D = flakeSurface;
    const driftCtx: CanvasRenderingContext2D = driftSurface;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const crystal = createCrystal();
    let width = 0;
    let height = 0;
    let drift: number[] = [];
    let flakes: SnowFlake[] = [];
    let bursts: SnowBurst[] = [];
    let carried = 0;
    let frame = 0;
    let last = 0;
    let pointer: PointerEvent | undefined;

    function createCrystal(): Path2D {
      const path = new Path2D();
      for (const [fromX, fromY, toX, toY] of crystalSegments()) {
        path.moveTo(fromX, fromY);
        path.lineTo(toX, toY);
      }
      return path;
    }

    function resize(): void {
      width = document.documentElement.clientWidth;
      height = window.innerHeight;
      const ratio = Math.min(devicePixelRatio, 2);
      for (const surface of [flakeCtx, driftCtx]) {
        if (!surface) continue;
        const canvas = surface.canvas;
        canvas.width = width * ratio;
        canvas.height = (canvas === flakeElement ? height : snowField.driftHeight) * ratio;
        surface.setTransform(ratio, 0, 0, ratio, 0, 0);
        surface.lineJoin = "round";
        surface.lineCap = "round";
      }
      drift = resampleDrift(drift, width);
      flakes = createFlakes(width, height);
    }

    function drawCrystal(surface: CanvasRenderingContext2D, flake: SnowFlake, dark: boolean): void {
      const scale = flake.scale * 0.6;
      surface.save();
      surface.translate(flake.x, flake.y);
      surface.rotate(flake.angle);
      surface.scale(scale, scale);
      surface.globalAlpha = flake.scale * (dark ? snowField.flakeAlphaDark : snowField.flakeAlphaLight);
      surface.lineWidth = snowField.flakeStrokeWidth;
      surface.stroke(crystal);
      surface.restore();
    }

    function drawDrift(
      surface: CanvasRenderingContext2D,
      heights: number[],
      offsetX: number,
      baseline: number,
      step: number,
    ): void {
      const lastX = offsetX + (heights.length - 1) * step;
      surface.save();
      surface.beginPath();
      surface.moveTo(offsetX, baseline);
      heights.forEach((value, index) => surface.lineTo(offsetX + index * step, baseline - value));
      surface.lineTo(lastX, baseline);
      surface.fill();
      surface.clip();
      surface.lineWidth = 2;
      surface.stroke();
      surface.restore();
    }

    function drawFlakes(now: number, delta: number, dark: boolean): void {
      advanceFlakes(flakes, delta, now, width, height, drift);
      flakeCtx.clearRect(0, 0, width, height);
      flakeCtx.strokeStyle = dark ? snowField.flakeColorDark : snowField.flakeColorLight;
      for (const flake of flakes) drawCrystal(flakeCtx, flake, dark);
    }

    function drawDriftLayer(delta: number, dark: boolean): void {
      advanceBursts(bursts, delta, drift);
      const surface = driftCtx;
      surface.clearRect(0, 0, width, snowField.driftHeight);
      surface.fillStyle = dark ? snowField.driftFillDark : snowField.driftFillLight;
      surface.strokeStyle = dark ? snowField.driftStrokeDark : snowField.driftStrokeLight;
      drawDrift(surface, drift, 0, snowField.driftHeight, snowField.columnStep);
      surface.save();
      surface.fillStyle = snowField.burstFill;
      surface.strokeStyle = dark ? snowField.burstStrokeDark : snowField.burstStrokeLight;
      for (const burst of bursts) {
        surface.globalAlpha = Math.min(1, burst.life / 0.22);
        surface.beginPath();
        surface.ellipse(
          burst.x,
          snowField.driftHeight - burst.height,
          burst.radius,
          burst.radius * 0.8,
          burst.angle,
          0,
          Math.PI * 2,
        );
        surface.fill();
        surface.stroke();
      }
      surface.restore();
    }

    function tick(now: number): void {
      frame = requestAnimationFrame(tick);
      if (now - last < snowField.frameInterval) return;
      const delta = Math.min((now - last) / 1000, snowField.maxDelta);
      last = now;
      const dark = document.documentElement.classList.contains("dark");
      drawFlakes(now, delta, dark);
      drawDriftLayer(delta, dark);
    }

    function sync(): void {
      cancelAnimationFrame(frame);
      if (reduce.matches || document.hidden) return;
      if (!width) resize();
      frame = requestAnimationFrame(tick);
    }

    function onResize(): void {
      resize();
      sync();
    }

    function onPointerMove(event: PointerEvent): void {
      if (!event.isPrimary || reduce.matches || !drift.length) return;
      const { clientX, clientY } = event;
      if (height - clientY > snowField.pointerReach + snowField.pointerTravel) {
        pointer = undefined;
        return;
      }
      const previous = pointer;
      const samePointer = previous?.pointerId === event.pointerId;
      const sameFast = Boolean(previous && samePointer && event.timeStamp - previous.timeStamp < 120);
      const origin = previous && sameFast ? previous : event;
      pointer = event;
      const reach = snowField.pointerSpan;
      const firstColumn = Math.max(
        0,
        Math.floor((Math.min(origin.clientX, clientX) - reach) / snowField.columnStep),
      );
      const lastColumn = Math.min(
        drift.length - 1,
        Math.ceil((Math.max(origin.clientX, clientX) + reach) / snowField.columnStep),
      );
      const velocity = Math.max(
        -1,
        Math.min(
          1,
          (clientX - origin.clientX) / Math.max(4, event.timeStamp - origin.timeStamp),
        ),
      );
      const result = digSnow(drift, {
        firstColumn,
        lastColumn,
        fromX: origin.clientX,
        fromY: origin.clientY,
        toX: clientX,
        toY: clientY,
        viewportHeight: height,
        pointerVelocity: velocity,
        carried,
      });
      carried = result.carried;
      bursts.push(...result.seeds);
      if (bursts.length > snowField.burstCap) bursts.splice(0, bursts.length - snowField.burstCap);
    }

    sync();
    reduce.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true, capture: true });

    return () => {
      cancelAnimationFrame(frame);
      reduce.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove, true);
    };
  });

</script>

<canvas
  bind:this={flakeCanvas}
  aria-hidden="true"
  class="pointer-events-none fixed inset-0 z-[70] size-full motion-reduce:hidden print:hidden"
/>
<canvas
  bind:this={driftCanvas}
  aria-hidden="true"
  class="pointer-events-none fixed inset-x-0 bottom-0 z-[70] w-full motion-reduce:hidden print:hidden"
  style:height="{snowField.driftHeight}px"
/>
