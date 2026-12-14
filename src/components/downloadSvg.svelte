<!--
  [INPUT]: 依赖 @/types/svg、download-assets 下载视图模型、@/ui/styles、@/utils/svgExport、@/utils/toast、@/utils/theme 与 @/ui/modal
  [OUTPUT]: 对外提供全页单实例 DownloadSvg 弹窗，支持单一与亮暗双版本 SVG/PNG 下载及按需动态加载 JSZip 打包
  [POS]: components 层的共享下载弹窗，提升至首页顶层单实例挂载，消除卡片级重复实例化
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { iSVG } from "@/types/svg";
  import Icon from "@/ui/icon.svelte";
  import Modal from "@/ui/modal.svelte";
  import { buttonClass } from "@/ui/styles";
  import { cn } from "@/utils/cn";
  import { mode } from "@/utils/theme";
  import { toast } from "@/utils/toast";
  import { getSvgContent } from "@/utils/getSvgContent";
  import { downloadZip, svgToPngBlob, triggerDownload } from "@/utils/svgExport";
  import { buildDownloadGroups, type DownloadGroup, type DownloadableAsset } from "./download-assets";

  export let svgInfo: iSVG | null = null;

  const formats = ["svg", "png"] as const;
  const dispatch = createEventDispatcher<{ close: void }>();
  const cardStyles =
    "flex h-full min-w-0 flex-col gap-3 rounded-md border border-neutral-200 bg-neutral-200/10 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-800/20";

  $: groups = svgInfo ? buildDownloadGroups(svgInfo, $mode) : [];

  const categoryText = (svg: iSVG) =>
    Array.isArray(svg.category) ? [...svg.category].sort().join(" - ") : svg.category;

  async function downloadSingle(item: DownloadableAsset, format: "svg" | "png") {
    if (!svgInfo) return;
    try {
      if (format === "svg") {
        const svgText = await getSvgContent(item.url);
        if (!svgText?.trim().startsWith("<svg")) throw new Error("Invalid SVG");
        triggerDownload(new Blob([svgText], { type: "image/svg+xml;charset=utf-8" }), `${item.filename}.svg`);
      } else {
        triggerDownload(await svgToPngBlob(item.url, { width: 512 }), `${item.filename}.png`);
      }
      toast.success(`正在下载 ${format.toUpperCase()} 格式...`, {
        description: `${svgInfo.title} - ${item.role === "wordmark" ? "组合标志" : "标识"} - ${categoryText(svgInfo)}`,
      });
    } catch {
      toast.error(`下载 ${format.toUpperCase()} 格式失败`, { description: svgInfo.title });
    }
  }

  async function downloadThemeZip(group: DownloadGroup, format: "svg" | "png") {
    if (!svgInfo || group.variant.kind !== "themed") return;
    try {
      const prefix = group.role === "wordmark" ? `${svgInfo.title}_wordmark` : svgInfo.title;
      await downloadZip(group.items, format, `${prefix}_light_dark_${format}.zip`);
      toast.success(`正在下载亮暗双版本（${format.toUpperCase()}）...`, {
        description: `${svgInfo.title} - ${group.label} - ${categoryText(svgInfo)}`,
      });
    } catch {
      toast.error("下载亮暗双版本失败", { description: svgInfo.title });
    }
  }
</script>

<Modal
  open={Boolean(svgInfo)}
  title={svgInfo ? `下载 ${svgInfo.title}` : ""}
  description="请选择品牌资源与下载格式。"
  class="md:max-w-2xl"
  on:close={() => dispatch("close")}
>
  {#if svgInfo}
    <div class={cn("mt-4 grid gap-3", groups.length > 1 ? "md:grid-cols-2" : "grid-cols-1")}>
      {#each groups as group}
        <div class={cardStyles}>
          <div class="flex items-center justify-between gap-2">
            <strong class="text-sm">{group.label}</strong>
            <span class="text-xs text-neutral-400">
              {group.variant.kind === "themed" ? "亮暗双版本" : "单一版本"}
            </span>
          </div>
          <div class="flex h-12 items-center justify-center">
            <img src={group.preview} alt={`${svgInfo.title} ${group.label}`} class="max-h-full max-w-full" />
          </div>

          {#if group.variant.kind === "themed"}
            <button type="button" class={buttonClass("surface", "sm", "w-full whitespace-nowrap")} on:click={() => downloadThemeZip(group, "svg")}>
              <Icon name="download" size={16} /><span>亮暗双版本 ZIP（SVG）</span>
            </button>
            <button type="button" class={buttonClass("surface", "sm", "w-full whitespace-nowrap")} on:click={() => downloadThemeZip(group, "png")}>
              <Icon name="download" size={16} /><span>亮暗双版本 ZIP（PNG）</span>
            </button>
          {/if}

          {#each group.items as item}
            <div class="space-y-2">
              {#if item.theme !== "single"}
                <p class="text-xs text-neutral-500 dark:text-neutral-400">{item.label}</p>
              {/if}
              <div class="grid grid-cols-2 gap-2">
                {#each formats as format}
                  <button
                    type="button"
                    class={buttonClass("surface", "sm", "w-full whitespace-nowrap")}
                    aria-label={`下载${group.label}・${item.label} ${format.toUpperCase()}`}
                    on:click={() => downloadSingle(item, format)}
                  >
                    <Icon name="download" size={16} /><span>{format.toUpperCase()}</span>
                  </button>
                {/each}
              </div>
            </div>
          {/each}
        </div>
      {/each}
    </div>
  {/if}
</Modal>
