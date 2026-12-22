<!--
  [INPUT]: 依赖 svelte 的 onMount/createEventDispatcher 与 @/data 的 totalSvgCount/exampleTitles，复用共享动效时序。
  [OUTPUT]: 对外提供 HomeSearch 底部悬浮搜索栏，支持 ⌘/Ctrl+F 快捷键聚焦与流光描边
  [POS]: 首页搜索入口。外框承载雪沿，输入框消费预生成示例词
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { enter, surface, toolbar } from "@/ui/motion";
  import { onMount, createEventDispatcher } from "svelte";
  import { totalSvgCount, exampleTitles } from "@/data";
  import SnowCap from "@/ui/snowCap.svelte";

  export let searchTerm = "";
  export let opacity = 1;

  const dispatch = createEventDispatcher<{ search: { value: string } }>();
  let inputElement: HTMLInputElement;
  let placeholderText = `在 ${totalSvgCount} 个矢量标志中搜索`;

  const emitSearch = (value: string) => dispatch("search", { value });

  onMount(() => {
    if (exampleTitles.length) {
      placeholderText = `试试搜索: ${exampleTitles[Math.floor(Math.random() * exampleTitles.length)]}`;
    }
    const onKeydown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        inputElement?.focus();
      }
    };
    window.addEventListener("keydown", onKeydown);
    return () => window.removeEventListener("keydown", onKeydown);
  });
</script>

<div use:toolbar class="fixed bottom-6 left-1/2 z-50 w-auto -translate-x-1/2 transition-opacity duration-150 ease-out" style:opacity>
  <div class="beam-wrapper" data-active>
    <SnowCap enabled={opacity > 0} />
    <div data-motion-toolbar class="relative w-[527px] max-w-[calc(100vw-48px)]">
      <svg
        class="pointer-events-none absolute left-[10px] top-1/2 h-3 w-3 -translate-y-1/2 text-[#8A8D8F] transition-colors peer-focus:text-[#06B30C] dark:text-neutral-500"
        width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"
      >
        <line x1="7.652" y1="7.652" x2="10.75" y2="10.75" /><circle cx="5" cy="5" r="3.75" />
      </svg>

      <input
        type="text"
        placeholder={placeholderText}
        bind:value={searchTerm}
        on:input={() => emitSearch(searchTerm)}
        bind:this={inputElement}
        class="peer w-full rounded-[10px] border border-[#1C1F21]/10 bg-[#EFF0F0] py-[10px] pl-[30px] pr-[30px] text-sm font-medium text-neutral-800 placeholder-[#8A8D8F] shadow-[0px_0.5px_0px_rgba(255,255,255,0.8)] transition-colors focus:border-[#06B30C] focus:outline-none focus:ring-1 focus:ring-[#06B30C]/50 dark:border-neutral-700/50 dark:bg-neutral-800 dark:text-neutral-200 dark:placeholder-neutral-500"
      />

      {#if !searchTerm}
        <div data-motion-toolbar use:surface={{ kind: "tooltip", direction: "left" }} in:enter|local={{ kind: "tooltip", direction: "left" }} class="absolute right-[7px] top-1/2 flex -translate-y-1/2 gap-[3px]">
          {#each ["⌘", "F"] as key}
            <span class="flex h-5 w-5 items-center justify-center rounded-[6px] bg-neutral-800/10 text-[10px] font-medium text-[#8A8D8F] dark:bg-neutral-600/20 dark:text-neutral-400">
              {key}
            </span>
          {/each}
        </div>
      {:else}
        <button
          aria-label="清空搜索"
          data-motion-toolbar
          use:surface={{ kind: "tooltip", direction: "left" }}
          in:enter|local={{ kind: "tooltip", direction: "left" }}
          on:click={() => {
            searchTerm = "";
            emitSearch("");
          }}
          class="absolute right-[7px] top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-[6px] bg-neutral-800/10 text-[#8A8D8F] transition-colors hover:bg-neutral-800/20 dark:bg-neutral-600/20 dark:text-neutral-400"
        >
          <svg width="8" height="8" viewBox="0 0 8 8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
            <path d="M1 1L7 7M7 1L1 7" />
          </svg>
        </button>
      {/if}
    </div>
  </div>
</div>

<style>
  .beam-wrapper { position: relative; border-radius: 12px; --beam-opacity: 1; }
  .beam-wrapper::after {
    clip-path: inset(0 calc((1 - var(--motion-toolbar-material, 1)) * 100%) 0 0);
    content: "";
    position: absolute;
    inset: -1px;
    border-radius: 11px;
    padding: 2px;
    pointer-events: none;
    z-index: 2;
    opacity: 0;
    background: conic-gradient(from var(--beam-angle), transparent 0%, transparent 45%, #ff3264 58%, #288cff 68%, #32c850 78%, #b428f0 88%, transparent 100%);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask-composite: exclude;
    animation: beam-fade-in 0.5s ease forwards, beam-spin 2.5s linear infinite;
  }
  @keyframes beam-spin { to { --beam-angle: 360deg; } }
  @keyframes beam-fade-in { to { opacity: var(--beam-opacity, 1); } }
  :global(html:not(.dark)) .beam-wrapper { --beam-opacity: 0.45; }
</style>
