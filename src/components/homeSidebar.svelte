<!--
  [INPUT]: 依赖 svelte 的 createEventDispatcher/onMount/tick、@/utils/cn 与 @/data/categories
  [OUTPUT]: 对外提供 HomeSidebar 分类侧栏组件，带滑动指示器并派发 select 事件
  [POS]: components 层的首页分类导航，被 +page.svelte 消费
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { createEventDispatcher, onMount, tick } from "svelte";
  import { cn } from "@/utils/cn";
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
  <nav bind:this={navElement} class="relative flex max-h-[calc(100vh-80px)] flex-col gap-1 overflow-y-auto pt-[6px]">
    {#if indicatorVisible}
      <div
        class="pointer-events-none absolute left-0 right-0 z-0 rounded-[10px] bg-[#1C1F21] shadow-[#FFFFFF33_0px_0.5px_0px_inset,#0A0A0B12_0px_0.5px_0px,#0A0A0B0A_0px_1px_2px_-1px]"
        style="top: {indicatorY}px; height: {indicatorHeight}px; transition: top 0.25s cubic-bezier(0.4, 0, 0.2, 1), height 0.2s ease;"
      />
    {/if}

    {#each allCategories as c}
      <button
        data-category={c.name}
        on:click={() => {
          selectedCategory = c.name;
          dispatch("select", { category: c.name });
        }}
        class={cn(
          "relative z-10 flex w-full items-center justify-between rounded-[10px] px-2.5 py-[10px] text-sm transition-colors duration-150",
          selectedCategory === c.name
            ? "text-white"
            : "text-[#8A8D8F] hover:bg-neutral-100 hover:text-neutral-600 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-300",
        )}
      >
        <span class="truncate font-medium">{c.name}</span>
        <span class="ml-1 flex-shrink-0 font-light">{c.count}</span>
      </button>
    {/each}
  </nav>
</aside>
