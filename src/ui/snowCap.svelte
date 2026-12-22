<script context="module" lang="ts">
  /**
   * [INPUT]: 依赖 snow 的雪沿高度模型与浏览器元素几何
   * [OUTPUT]: 提供局部 SVG 雪沿和可按滚动容器裁剪的碰撞几何
   * [POS]: ui 层的积雪表面。宿主决定位置，snowLayer 推进沉降
   * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
   */
  import { ledgeProfile, resampleDrift, snowField, type SnowLedge } from "@/ui/snow";

  export const snowCaps = new Set<{
    measure(height: number): SnowLedge | undefined;
    paint(): void;
  }>();
</script>

<script lang="ts">
  import { onMount } from "svelte";

  export let enabled = true;
  export let clipTo: HTMLElement | undefined = undefined;

  let svg: SVGSVGElement;
  let outline: SVGPathElement;
  const viewBoxWidth = 100;
  const inset = `${snowField.ledgeInset}px`;

  onMount(() => {
    const ledge: SnowLedge = { left: 0, top: 0, width: 0, drift: [], dirty: false };
    const phase = Math.random() * 2 * Math.PI;
    let columns = 0;

    function initialHeight(index: number, count: number): number {
      const wave = Math.sin((index / (count - 1)) * 6 * Math.PI + phase);
      const fill = snowField.ledgeInitialFill + snowField.ledgeInitialVariation * wave;
      return fill * ledgeProfile(index, count);
    }

    const cap = {
      measure(height: number): SnowLedge | undefined {
        if (!enabled) return;
        const { left, top, width } = svg.getBoundingClientRect();
        if (top < 0 || top > height || width === 0) return;
        if (clipTo) {
          const clipTop = clipTo.getBoundingClientRect().top + clipTo.clientTop;
          if (top < clipTop || top >= clipTop + clipTo.clientHeight) return;
        }
        const count = Math.ceil(width / snowField.columnStep) + 1;
        if (count !== columns) {
          ledge.drift = resampleDrift(ledge.drift, width, initialHeight)
            .map((value, index) => Math.min(value, ledgeProfile(index, count)));
          ledge.dirty = true;
          columns = count;
        }
        ledge.left = left;
        ledge.top = top;
        ledge.width = width;
        return ledge;
      },
      paint(): void {
        if (!ledge.dirty) return;
        const step = viewBoxWidth / (ledge.drift.length - 1);
        let path = "M 0 0";
        for (let index = 1; index < ledge.drift.length - 1; index++) {
          const height = ledge.drift[index];
          const midpoint = (height + ledge.drift[index + 1]) / 2;
          path += ` Q ${(index * step).toFixed(2)} ${(-height).toFixed(2)} ${((index + 0.5) * step).toFixed(2)} ${(-midpoint).toFixed(2)}`;
        }
        outline.setAttribute("d", `${path} T ${viewBoxWidth} 0`);
        ledge.dirty = false;
      },
    };

    snowCaps.add(cap);
    return () => { snowCaps.delete(cap); };
  });
</script>

<svg
  bind:this={svg}
  aria-hidden="true"
  class="pointer-events-none absolute top-0 h-px overflow-visible motion-reduce:hidden print:hidden"
  style:left={inset}
  style:width="calc(100% - 2 * {inset})"
  style:--snow-fill-light={snowField.driftFillLight}
  style:--snow-fill-dark={snowField.driftFillDark}
  style:--snow-stroke-light={snowField.driftStrokeLight}
  style:--snow-stroke-dark={snowField.driftStrokeDark}
  viewBox="0 0 {viewBoxWidth} 1"
  preserveAspectRatio="none"
>
  <path bind:this={outline} vector-effect="non-scaling-stroke" stroke-width="1" />
</svg>

<style>
  path {
    fill: var(--snow-fill-light);
    stroke: var(--snow-stroke-light);
  }

  :global(.dark) path {
    fill: var(--snow-fill-dark);
    stroke: var(--snow-stroke-dark);
  }
</style>
