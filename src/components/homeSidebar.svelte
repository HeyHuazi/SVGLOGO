<!--
  [INPUT]: 依赖分类索引、共享动效时序、指示器样式和 snowCap 的雪沿
  [OUTPUT]: 提供带积雪指示器的分类侧栏，并派发 select 事件
  [POS]: components 层的首页分类导航，被 +page.svelte 消费
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { motionTokens, motionRate, settleCurve, surface } from "@/ui/motion";
  import { createEventDispatcher, onMount, tick } from "svelte";
  import { cn } from "@/utils/cn";
  import { segmentActiveClass } from "@/ui/styles";
  import SnowCap from "@/ui/snowCap.svelte";
  import { categories } from "@/data/categories";

  export let selectedCategory = "全部";

  const dispatch = createEventDispatcher<{ select: { category: string } }>();
  const allCategories = [
    { name: "全部", count: categories.reduce((sum, c) => sum + c.count, 0) },
    ...categories,
  ];

  let navElement: HTMLElement;
  let indicatorY = 0;
  let indicatorHeight = 44;
  let indicatorVisible = false;

  async function updateIndicator() {
    await tick();
    const active = navElement?.querySelector<HTMLElement>(`[data-category="${selectedCategory}"]`);
    if (!active) return;
    indicatorY = active.getBoundingClientRect().top - navElement.getBoundingClientRect().top + navElement.scrollTop;
    indicatorHeight = active.getBoundingClientRect().height;
    indicatorVisible = true;
  }

  $: if (selectedCategory && navElement) updateIndicator();
  onMount(updateIndicator);
</script>

<aside class="sticky top-20 hidden w-[160px] flex-shrink-0 self-start bg-[#FAFAFA] dark:bg-neutral-900 md:block">
  <nav bind:this={navElement} class="relative flex max-h-[calc(100vh-80px)] flex-col gap-1 overflow-y-auto px-0.5 py-1.5">
    {#if indicatorVisible}
      <div
        class={cn("pointer-events-none absolute left-0.5 right-0.5 z-0", segmentActiveClass)}
        use:surface={{ kind: "page" }}
        style="top: {indicatorY}px; height: {indicatorHeight}px; transition-property: top, height; transition-duration: {$motionTokens.page.duration * $motionTokens.page.speed / $motionRate}ms; transition-timing-function: {settleCurve};"
      >
        <SnowCap clipTo={navElement} />
      </div>
    {/if}

    {#each allCategories as c}
      <button
        type="button"
        data-category={c.name}
        aria-current={selectedCategory === c.name ? "page" : undefined}
        on:click={() => {
          selectedCategory = c.name;
          dispatch("select", { category: c.name });
        }}
        class={cn(
          "relative z-10 flex w-full items-center justify-between rounded-[10px] px-2.5 py-[9px] text-sm transition-colors duration-150",
          selectedCategory === c.name
            ? "text-neutral-950 dark:text-white"
            : "text-neutral-500 hover:bg-neutral-200/60 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/80 dark:hover:text-neutral-200",
        )}
      >
        <span class={cn("truncate", selectedCategory === c.name ? "font-semibold" : "font-medium")}>{c.name}</span>
        <span
          class={cn(
            "ml-1 flex-shrink-0 font-mono text-xs tabular-nums",
            selectedCategory === c.name
              ? "font-medium text-neutral-600 dark:text-neutral-300"
              : "font-normal text-neutral-400 dark:text-neutral-500",
          )}
        >
          {c.count}
        </span>
      </button>
    {/each}
  </nav>
</aside>
