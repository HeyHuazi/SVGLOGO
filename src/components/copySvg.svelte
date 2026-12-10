<!--
  [INPUT]: 依赖 @/types/svg、@/types/assets、@/utils/getSvgContent、@/utils/svgExport、@/utils/clipboard 与 @/utils/toast
  [OUTPUT]: 对外提供零 bits-ui 依赖的 CopySvg 复制菜单组件，支持复制当前主题 SVG 源码或 PNG 位图到剪贴板
  [POS]: components 层的共享 SVG 复制组件，被 svgCard 消费
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { resolveStoredAsset } from "@/types/assets";
  import type { iSVG } from "@/types/svg";
  import Icon from "@/ui/icon.svelte";
  import { getSvgContent } from "@/utils/getSvgContent";
  import { svgToPngBlob } from "@/utils/svgExport";
  import { clipboard } from "@/utils/clipboard";
  import { toast } from "@/utils/toast";
  import { buttonStyles } from "@/ui/styles";
  import { cn } from "@/utils/cn";

  export let iconSize = 16;
  export let iconStroke = 1.8;
  export let isWordmarkSvg = false;
  export let svgInfo: iSVG;

  let open = false;
  let isLoading = false;
  let rootEl: HTMLDivElement;

  const getSvgUrl = () => {
    const theme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    const asset = isWordmarkSvg ? svgInfo.wordmark : svgInfo.route;
    if (!asset) throw new Error("Wordmark 资源不存在");
    return resolveStoredAsset(asset, theme, `${svgInfo.title}${isWordmarkSvg ? " Wordmark" : " 主 Logo"}`);
  };

  async function copySvg() {
    open = false;
    try {
      await clipboard(await getSvgContent(getSvgUrl()));
      const cat = Array.isArray(svgInfo.category) ? [...svgInfo.category].sort().join(" - ") : svgInfo.category;
      toast.success(isWordmarkSvg ? "已复制组合 SVG 到剪贴板" : "已复制到剪贴板", {
        description: `${svgInfo.title} - ${cat}`,
      });
    } catch {
      toast.error("复制 SVG 失败", { description: svgInfo.title });
    }
  }

  async function copyPng() {
    open = false;
    isLoading = true;
    try {
      const blob = await svgToPngBlob(getSvgUrl(), { width: 500, height: 500 });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast.success("已复制 PNG 到剪贴板", { description: `${svgInfo.title} - ${svgInfo.category}` });
    } catch {
      toast.error("复制 PNG 失败", { description: svgInfo.title });
    } finally {
      isLoading = false;
    }
  }

  function handleWindowClick(event: MouseEvent) {
    if (open && rootEl && !rootEl.contains(event.target as Node)) open = false;
  }
</script>

<svelte:window
  on:click={handleWindowClick}
  on:keydown={(e) => {
    if (open && e.key === "Escape") open = false;
  }}
/>

<div class="relative" bind:this={rootEl}>
  <button
    type="button"
    title="复制 SVG 或 PNG"
    aria-label="复制 SVG 或 PNG"
    aria-expanded={open}
    on:click|stopPropagation={() => (open = !open)}
    class="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md p-2 text-[#737373] duration-100 hover:bg-neutral-200 dark:hover:bg-neutral-700/40"
  >
    {#if open}
      <Icon name="x" size={iconSize} strokeWidth={iconStroke} />
    {:else if isLoading}
      <Icon name="loader" size={iconSize} strokeWidth={iconStroke} class="animate-spin" />
    {:else}
      <Icon name="copy" size={iconSize} strokeWidth={iconStroke} />
    {/if}
  </button>

  {#if open}
    <div
      class="absolute bottom-full left-1/2 z-50 mb-1.5 flex w-36 -translate-x-1/2 flex-col space-y-2 rounded-lg border border-neutral-200 bg-white p-2 shadow-lg dark:border-neutral-800 dark:bg-neutral-900"
    >
      <button
        type="button"
        class={cn(buttonStyles, "h-9 w-full justify-center rounded-md px-3 text-xs")}
        title={isWordmarkSvg ? "复制组合 SVG 到剪贴板" : "复制 SVG 到剪贴板"}
        on:click={copySvg}
      >
        <Icon name="clipboard" size={14} strokeWidth={2} />
        <span>复制 SVG</span>
      </button>
      <button
        type="button"
        class={cn(buttonStyles, "h-9 w-full justify-center rounded-md px-3 text-xs")}
        title="复制 PNG 到剪贴板"
        disabled={isLoading}
        on:click={copyPng}
      >
        <Icon name="clipboard" size={14} strokeWidth={2} />
        <span>复制 PNG</span>
      </button>
    </div>
  {/if}
</div>
