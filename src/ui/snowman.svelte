<script lang="ts">
  /**
   * [INPUT]: 依赖浏览器 pointermove、pointerleave 与媒体查询 (min-width: 1025px) + prefers-reduced-motion
   * [OUTPUT]: 对外提供右下角像素雪人，随指针距离产生头部倾斜、目光与鼻子朝向，离开页面复原
   * [POS]: ui 层的雪景装饰搭档，挂在根布局并位于飘雪层之下；仅桌面视口与允许动效时响应指针
   * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
   */
  import { onMount } from "svelte";

  let host: SVGSVGElement | undefined;

  onMount(() => {
    if (!host) return;
    const element = host;
    const active = matchMedia("(min-width: 1025px) and (prefers-reduced-motion: no-preference)");

    function reset(): void {
      element.style.removeProperty("--tilt");
      element.style.removeProperty("--gaze");
      element.style.removeProperty("--nose");
    }

    function follow(event: PointerEvent): void {
      if (!active.matches || event.pointerType === "touch") return;
      const rect = element.getBoundingClientRect();
      const dx = rect.left + rect.width / 2 - event.clientX;
      const dy = event.clientY - (rect.top + 28);
      const distance = Math.max(36, Math.hypot(dx, dy));
      const lateral = dx / distance;
      const vertical = Math.min(dy / distance, 0.25);
      element.style.setProperty("--tilt", `${lateral * vertical * 8}deg`);
      element.style.setProperty("--gaze", `translate(${lateral * 2.5}px, ${vertical * 1.2 - 0.4}px)`);
      element.style.setProperty("--nose", `scaleX(${lateral})`);
    }

    window.addEventListener("pointermove", follow, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    active.addEventListener("change", reset);
    return () => {
      window.removeEventListener("pointermove", follow);
      document.documentElement.removeEventListener("pointerleave", reset);
      active.removeEventListener("change", reset);
    };
  });
</script>

<svg
  bind:this={host}
  aria-hidden="true"
  class="pointer-events-none fixed bottom-0 right-[6vw] z-[65] hidden -scale-x-100 min-[1025px]:block print:hidden"
  width="68"
  height="80"
  viewBox="0 0 34 40"
  shape-rendering="crispEdges"
>
  <g fill="none" stroke="#825239" stroke-width="1.5">
    <path d="M10 27 2 19m3 3v-5m-1 5H0M24 26l8-10m-3 4v-6m0 6h5" />
  </g>
  <g fill="#fff" stroke="#aabed0">
    <path d="M10 20h14v2h3v4h2v9h-2v3h-3v2H10v-2H7v-3H5v-9h2v-4h3Z" />
  </g>
  <path fill="#dceaf4" d="M6 27h2v5h2v3h4v2h11v1h-2v1H11v-2H8v-3H6Z" />
  <path fill="#27313c" d="M18 25h2v2h-2zm0 5h2v2h-2zm0 5h2v2h-2Z" />
  <g
    class="motion-safe:transition-transform"
    style="transform-origin: 17px 20px; transform: rotate(var(--tilt, 0deg))"
  >
    <path fill="#fff" stroke="#aabed0" d="M10 7h14v3h2v7h-2v3H10v-3H8v-7h2Z" />
    <path fill="#dceaf4" d="M9 11h2v5h2v2h8v1H11v-3H9Z" />
    <g class="motion-safe:transition-transform" style="transform: var(--gaze, translate(2.5px, -0.4px))">
      <path fill="#27313c" d="M12.5 12h2v2h-2zm7 0h2v2h-2Z" />
      <path fill="#f4a9a4" d="M11.5 15h2v1h-2zm9 0h2v1h-2Z" />
      <path fill="#ff862f" d="M16 14h3v3h-3Z" />
      <path
        class="motion-safe:transition-transform"
        style="transform-origin: 17px 15px; transform: var(--nose, scaleX(1))"
        fill="#ff862f"
        d="M17 14h4v1h4v1h-4v1h-4Z"
      />
    </g>
    <path fill="#ec4437" d="M9 8V5h2V3h3V2h6v1h3v2h2v3Z" />
    <path fill="#b92828" d="M7 7h20v3H7Z" />
    <path fill="#fff" stroke="#c1d1df" d="M13 1h4v3h-4Z" />
  </g>
  <path fill="#b92828" d="M9 19h16v4H9zm3 4h4v5h-2v3h-4v-5h2Z" />
  <path fill="#ec4437" d="M9 19h16v2H9zm1 8h4v2h-4Z" />
</svg>
