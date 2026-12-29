<script lang="ts">
  import { enter, surface } from "@/ui/motion";
  /**
   * [INPUT]: 依赖 iSVG、types/assets 主题解析、@/ui/styles、@/utils/theme、@/utils/toast、config/pilot-brands 详情链接解析、CopySvg 与调用方图片优先级，复用共享动效时序。
   * [OUTPUT]: 对外提供 SvgCard 轻量卡片，支持即时首屏出图、主题切换、复制、触发页级下载弹窗、官网外链、试点品牌详情页入口与交互时预解码的 Wordmark 切换
   * [POS]: components 的核心卡片视图；不再每卡挂载 Dialog 实例，下载动作向上派发给首页唯一弹窗
   * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
   */
  import { createEventDispatcher } from "svelte";
  import { resolveStoredAsset } from "@/types/assets";
  import type { iSVG } from "@/types/svg";
  import Icon from "@/ui/icon.svelte";
  import { buttonClass } from "@/ui/styles";
  import { toast } from "@/utils/toast";
  import { mode } from "@/utils/theme";
  import { getPilotDetailHref } from "@/config/pilot-brands";
  import CopySvg from "./copySvg.svelte";

  export let svgInfo: iSVG;
  export let showGroup = false;
  export let imageLoadPriority: "high" | "normal" | "low" = "low";

  const dispatch = createEventDispatcher<{ download: iSVG }>();
  const iconBtnClass = buttonClass("icon", "md");

  let wordmarkSvg = false;
  let imageFailed = false;
  let previousImgSrc = "";

  $: imageLoading = (imageLoadPriority === "low" ? "lazy" : "eager") as "eager" | "lazy";
  $: imageFetchPriority = (
    imageLoadPriority === "high" ? "high" : imageLoadPriority === "low" ? "low" : "auto"
  ) as "high" | "auto" | "low";

  let previewRequest: { src: string; ready: Promise<boolean> } | undefined;
  let switchingPreview = false;

  $: logoSrc = resolveStoredAsset(svgInfo.route, $mode, `${svgInfo.title} 主 Logo`);
  $: wordmarkSrc = svgInfo.wordmark
    ? resolveStoredAsset(svgInfo.wordmark, $mode, `${svgInfo.title} Wordmark`)
    : "";
  $: imgSrc = wordmarkSvg ? wordmarkSrc : logoSrc;
  $: nextImgSrc = wordmarkSvg ? logoSrc : wordmarkSrc;
  $: detailHref = getPilotDetailHref(svgInfo.route);

  function preparePreview() {
    if (!nextImgSrc) return;
    if (previewRequest?.src === nextImgSrc) return previewRequest;
    const image = new Image();
    image.src = nextImgSrc;
    previewRequest = { src: nextImgSrc, ready: image.decode().then(() => true, () => false) };
    return previewRequest;
  }

  async function switchPreview() {
    if (switchingPreview) return;
    const request = preparePreview();
    if (!request) return;

    switchingPreview = true;
    const ready = await request.ready;
    switchingPreview = false;
    if (request.src !== nextImgSrc) return;

    if (ready) {
      wordmarkSvg = !wordmarkSvg;
    } else {
      previewRequest = undefined;
      toast.error("预览加载失败，请重试");
    }
  }

  $: if (imgSrc !== previousImgSrc) {
    previousImgSrc = imgSrc;
    imageFailed = false;
  }
</script>

<div
  class="flex h-[180.5px] w-full flex-col items-center rounded-[15px] border-[0.5px] border-[#1C1F211A] bg-white shadow-[0px_0.5px_0px_#0A0A0B12,0px_9px_5px_-2px_#0A0A0B03,0px_5px_4px_-1px_#0A0A0B05,0px_2px_3px_-1px_#0A0A0B0A] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-[0px_0.5px_0px_#0A0A0B12,0px_4px_6px_-1px_#0A0A0B0A,0px_9px_5px_-2px_#0A0A0B05,0px_2px_3px_-1px_#0A0A0B07] dark:border-[#FFFFFF26] dark:bg-[#2A2C2D] dark:shadow-[0px_0.5px_0px_#0A0A0B2D,0px_9px_5px_-2px_#0A0A0B06,0px_5px_4px_-1px_#0A0A0B0D,0px_2px_3px_-1px_#0A0A0B1A]"
>
  <div
    class="relative flex min-h-[86px] w-full flex-1 items-center justify-center rounded-t-[15px] bg-[radial-gradient(ellipse_54.24%_130.95%_at_50%_50.3%,#FFFFFF,#F5F5F5)] px-5 py-5 dark:bg-[radial-gradient(circle_farthest-corner_at_50%_50%,#2A2C2D,#252728)]"
  >
    {#if imageFailed}
      <p use:surface={{ kind: "page" }} in:enter|local={{ kind: "page" }} class="text-xs text-neutral-400 dark:text-neutral-500">预览加载失败</p>
    {:else}
      {#key imgSrc}
      <img
        use:surface={{ kind: "page" }}
        in:enter|local={{ kind: "page" }}
        class="max-h-[36px] max-w-[148px] select-none object-contain"
        src={imgSrc}
        alt={svgInfo.title}
        title={svgInfo.title}
        width={148}
        height={36}
        loading={imageLoading}
        fetchpriority={imageFetchPriority}
        decoding="async"
        on:error={() => (imageFailed = true)}
      />
      {/key}
    {/if}
  </div>

  <div class="flex w-full flex-col items-center gap-0.5 px-3 pb-1.5 pt-2">
    <p class="w-full truncate text-center text-[13px] font-medium leading-[150%] text-[#171717] dark:text-white" title={svgInfo.title}>
      {#if detailHref}
        <a href={detailHref} class="hover:text-[#01B30B] hover:underline hover:underline-offset-2 dark:hover:text-[#22C55E]">{svgInfo.title}</a>
      {:else}
        {svgInfo.title}
      {/if}
    </p>
    <span class="text-[10px] leading-[150%] text-[#A3A3A3]">
      {#if showGroup}
        {Array.isArray(svgInfo.category) ? svgInfo.category.join(" / ") : svgInfo.category}
      {:else if svgInfo.wordmark !== undefined}
        支持标识/组合切换
      {:else}
        SVG 矢量格式
      {/if}
    </span>
    {#if detailHref}
      <a href={detailHref} class="text-[10px] font-medium leading-[140%] text-[#01B30B] hover:underline dark:text-[#22C55E]">品牌详情页</a>
    {/if}
  </div>

  <div class="flex w-full items-center justify-center gap-1 rounded-b-[15px] bg-neutral-50/50 px-2 py-1.5 dark:bg-neutral-800/30">
    <CopySvg iconSize={16} iconStroke={1.8} {svgInfo} isWordmarkSvg={wordmarkSvg} />

    <button
      type="button"
      title="下载 SVG 或 PNG"
      aria-label="下载 SVG 或 PNG"
      class={iconBtnClass}
      on:click={() => dispatch("download", svgInfo)}
    >
      <Icon name="download" size={16} strokeWidth={1.8} />
    </button>

    {#if svgInfo.url && svgInfo.category !== "气象预警"}
      <a href={svgInfo.url} title="官网" target="_blank" rel="noopener noreferrer" class={iconBtnClass} aria-label="访问官网">
        <Icon name="link" size={16} strokeWidth={1.8} />
      </a>
    {/if}

    {#if svgInfo.wordmark !== undefined}
      <button
        type="button"
        title={switchingPreview ? "正在加载预览" : wordmarkSvg ? "显示标识" : "显示组合"}
        aria-label={switchingPreview ? "正在加载预览" : wordmarkSvg ? "显示标识" : "显示组合"}
        aria-busy={switchingPreview}
        on:pointerenter={preparePreview}
        on:click={switchPreview}
        class={iconBtnClass}
      >
        {#if switchingPreview}
          <span class="motion-safe:animate-spin"><Icon name="loader" size={16} strokeWidth={1.8} /></span>
        {:else}
          <Icon name={wordmarkSvg ? "sparkles" : "baseline"} size={16} strokeWidth={1.8} />
        {/if}
      </button>
    {/if}
  </div>
</div>
