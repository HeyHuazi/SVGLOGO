<script lang="ts">
  /**
   * [INPUT]: 依赖 snow 的沉降、挖雪和粒子推进，读取 snowCap 登记的雪沿
   * [OUTPUT]: 提供全屏飘雪、底部与雪沿的沉降、扫雪和粒子飞溅
   * [POS]: ui 层的全局雪景，由根布局挂载并统一驱动飘雪和积雪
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
    sweepLedge,
    type SnowBurst,
    type SnowFlake,
    type SnowLedge,
    type SnowSweep,
  } from "@/ui/snow";
  import { snowCaps } from "@/ui/snowCap.svelte";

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
    const bursts: SnowBurst[] = [];
    const ledgeBursts: SnowBurst[] = [];
    const ledges: SnowLedge[] = [];
    let carried = 0;
    let ledgeCarried = 0;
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
      ledges.length = 0;
      for (const cap of snowCaps) {
        const ledge = cap.measure(height);
        if (ledge) ledges.push(ledge);
      }
      advanceFlakes(flakes, delta, now, width, height, drift, ledges);
      for (const cap of snowCaps) cap.paint();
      flakeCtx.clearRect(0, 0, width, height);
      flakeCtx.strokeStyle = dark ? snowField.flakeColorDark : snowField.flakeColorLight;
      for (const flake of flakes) drawCrystal(flakeCtx, flake, dark);
      advanceBursts(ledgeBursts, delta, drift);
      drawBursts(flakeCtx, ledgeBursts, height, dark);
    }

    function drawDriftLayer(delta: number, dark: boolean): void {
      advanceBursts(bursts, delta, drift);
      const surface = driftCtx;
      surface.clearRect(0, 0, width, snowField.driftHeight);
      surface.fillStyle = dark ? snowField.driftFillDark : snowField.driftFillLight;
      surface.strokeStyle = dark ? snowField.driftStrokeDark : snowField.driftStrokeLight;
      drawDrift(surface, drift, 0, snowField.driftHeight, snowField.columnStep);
      drawBursts(surface, bursts, snowField.driftHeight, dark);
    }

    function drawBursts(
      surface: CanvasRenderingContext2D,
      particles: SnowBurst[],
      baseline: number,
      dark: boolean,
    ): void {
      if (!particles.length) return;
      surface.save();
      surface.fillStyle = snowField.burstFill;
      surface.strokeStyle = dark ? snowField.burstStrokeDark : snowField.burstStrokeLight;
      for (const burst of particles) {
        surface.globalAlpha = Math.min(1, burst.life / 0.22);
        surface.beginPath();
        surface.ellipse(
          burst.x,
          baseline - burst.height,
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
      pointer = undefined;
      if (reduce.matches || document.hidden) return;
      if (!width) resize();
      frame = requestAnimationFrame(tick);
    }

    function onResize(): void {
      resize();
      sync();
    }

    function pointerTrack(origin: PointerEvent, event: PointerEvent): SnowSweep {
      const velocity = Math.max(
        -1,
        Math.min(
          1,
          (event.clientX - origin.clientX) / Math.max(4, event.timeStamp - origin.timeStamp),
        ),
      );
      return {
        fromX: origin.clientX,
        fromY: origin.clientY,
        toX: event.clientX,
        toY: event.clientY,
        pointerVelocity: velocity,
      };
    }

    function appendBursts(particles: SnowBurst[], seeds: SnowBurst[]): void {
      particles.push(...seeds);
      const excess = particles.length - snowField.burstCap;
      if (excess > 0) particles.splice(0, excess);
    }

    function onPointerMove(event: PointerEvent): void {
      if (!event.isPrimary || reduce.matches || !drift.length) return;
      const origin = pointer?.pointerId === event.pointerId && event.timeStamp - pointer.timeStamp < 120
        ? pointer
        : event;
      pointer = event;
      if (event.pointerType === "mouse" && ledges.length) {
        const track = pointerTrack(origin, event);
        for (const ledge of ledges) {
          const result = sweepLedge(ledge, track, ledgeCarried, height);
          ledgeCarried = result.carried;
          appendBursts(ledgeBursts, result.seeds);
        }
      }
      const groundReach = snowField.pointerReach + snowField.pointerTravel;
      if (height - event.clientY > groundReach) return;
      const groundOrigin = height - origin.clientY > groundReach ? event : origin;
      const result = digSnow(drift, { ...pointerTrack(groundOrigin, event), baseline: height, carried });
      carried = result.carried;
      appendBursts(bursts, result.seeds);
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
