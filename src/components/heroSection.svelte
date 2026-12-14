<!--
  [INPUT]: 依赖 svelte 的 onMount、@/data 的 heroSvgs/totalSvgCount、types/assets 与 @/data/changelog，复用共享动效时序。
  [OUTPUT]: 对外提供 HeroSection 首屏组件，装饰轮播图片空闲懒加载让位内容首屏 LCP
  [POS]: components 层的首页 Hero，仅消费 20 条精简切片，不拉入全量索引
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { enter, surface } from "@/ui/motion";
  import { onMount } from "svelte";
  import { resolveStoredAsset } from "@/types/assets";
  import { heroSvgs, totalSvgCount, lastUpdated } from "@/data";

  const rows = [
    { items: heroSvgs.slice(0, 7), top: 0, dir: "right", dur: "40s" },
    { items: heroSvgs.slice(7, 13), top: 92, dir: "left", dur: "30s" },
    { items: heroSvgs.slice(13, 20), top: 184, dir: "right", dur: "35s" },
  ];
  const getImagePath = (route: (typeof heroSvgs)[number]["route"]) =>
    resolveStoredAsset(route, "light", "Hero 主 Logo");
  const hideOnError = (e: Event) => {
    (e.currentTarget as HTMLImageElement).style.display = "none";
  };

  let carouselReady = false;
  onMount(() => {
    const start = () => (carouselReady = true);
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(start, { timeout: 1200 });
      return () => cancelIdleCallback(id);
    }
    const timer = setTimeout(start, 200);
    return () => clearTimeout(timer);
  });
</script>

<section class="w-full bg-[#FAFAFA] selection:bg-[#06B30C]/20 selection:text-[#06B30C] dark:bg-neutral-900">
  <div class="mx-auto max-w-[1280px] px-7 pb-5 pt-12">
    <div class="flex flex-col items-start gap-12 lg:flex-row lg:gap-8">
      <div class="min-w-0 flex-1 lg:max-w-[590px]">
        <div class="flex flex-col gap-2.5">
          <span class="mb-1 text-base font-medium text-[#06B30C] dark:text-green-500">
            {totalSvgCount}+ 矢量标志
          </span>
          <h1 class="text-[60px] font-bold leading-none tracking-tight text-black dark:text-white">
            国内矢量标志收录
          </h1>
          <p class="mt-2 max-w-[590px] text-base leading-relaxed text-black/50 dark:text-neutral-400">
            专注收录国内矢量 LOGO，免费在线下载矢量 LOGO 素材，为设计师和开发者提供高质量的品牌标识资源。
          </p>
        </div>

        <div class="mt-12 flex items-center gap-8">
          <div>
            <div class="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              可下载/复制格式：
            </div>
            <div class="mt-3 flex items-center gap-2 font-mono text-xs font-semibold text-black dark:text-white">
              <span class="rounded border border-neutral-300 px-1.5 py-0.5 dark:border-neutral-700">SVG</span>
              <span class="rounded border border-neutral-300 px-1.5 py-0.5 dark:border-neutral-700">PNG</span>
            </div>
          </div>
          <div class="w-px self-stretch bg-neutral-200 dark:bg-neutral-700"></div>
          <div>
            <div class="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              上次更新时间:
            </div>
            <a
              href="/about#更新日志"
              class="group/date mt-3 inline-flex items-center gap-1.5 text-base text-black transition-colors duration-150 hover:text-[#06B30C] dark:text-white dark:hover:text-green-500"
            >
              <span>{lastUpdated}</span>
              <svg width="18" height="18" viewBox="0 0 18 18" class="transition-transform duration-150 group-hover/date:translate-x-0.5">
                <polyline points="6.5 2.75 12.75 9 6.5 15.25" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      <div class="hidden w-[585px] flex-shrink-0 lg:block">
        <div class="relative h-[271px] overflow-hidden rounded-xl">
          {#each rows as row}
            <div
              class="absolute flex gap-3 {row.dir === 'right' ? 'animate-carousel-right' : 'animate-carousel-left'}"
              style="top: {row.top}px; animation-duration: {row.dur};"
            >
              {#each [...row.items, ...row.items] as svg, index}
                <div class="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-xl border border-neutral-100 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:border-neutral-700 dark:bg-neutral-800">
                  {#if carouselReady}
                    <img
                      use:surface={{ kind: "list", index }}
                      in:enter|local={{ kind: "list", index }}
                      src={getImagePath(svg.route)}
                      alt={svg.title}
                      class="h-8 w-8 object-contain"
                      loading="lazy"
                      fetchpriority="low"
                      decoding="async"
                      on:error={hideOnError}
                    />
                  {/if}
                </div>
              {/each}
            </div>
          {/each}
          <div class="pointer-events-none absolute left-0 top-0 z-10 h-full w-[30px] bg-gradient-to-r from-[#FAFAFA] to-transparent dark:from-neutral-900"></div>
          <div class="pointer-events-none absolute right-0 top-0 z-10 h-full w-[30px] bg-gradient-to-l from-[#FAFAFA] to-transparent dark:from-neutral-900"></div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  @keyframes carousel-right {
    0% { transform: translateX(-50%); }
    100% { transform: translateX(0); }
  }
  @keyframes carousel-left {
    0% { transform: translateX(0); }
    100% { transform: translateX(-50%); }
  }
  .animate-carousel-right { animation: carousel-right linear infinite; }
  .animate-carousel-left { animation: carousel-left linear infinite; }
</style>
