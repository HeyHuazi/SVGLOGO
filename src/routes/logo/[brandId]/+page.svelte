<!--
  [INPUT]: 依赖 $types PageData、types/assets 主题资源解析、@/utils/svgExport、@/utils/getSvgContent、@/utils/clipboard、@/utils/toast、@/ui/styles、Navbar 与 Footer
  [OUTPUT]: 对外提供试点品牌独立详情页，支持主标/组合标切换、深浅背景预览、SVG/PNG 下载、复制 SVG、复制直链、来源/note 展示与试点互链
  [POS]: routes/logo/[brandId] 的公开详情视图；预览底色切换只改变背景不改动下载文件，导出与剪贴板复用 utils 统一管线
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { resolveStoredAsset } from "@/types/assets";
  import type { PageData } from "./$types";
  import Icon from "@/ui/icon.svelte";
  import { buttonClass } from "@/ui/styles";
  import { getSvgContent } from "@/utils/getSvgContent";
  import { svgToPngBlob, triggerDownload } from "@/utils/svgExport";
  import { clipboard } from "@/utils/clipboard";
  import { toast } from "@/utils/toast";
  import Navbar from "@/components/navbar.svelte";
  import Footer from "@/components/footer.svelte";

  export let data: PageData;

  let selected: "primary" | "wordmark" = "primary";
  let previewBg: "light" | "dark" = "light";
  let busy = "";

  $: detail = data.detail;
  $: hasWordmark = Boolean(detail.wordmark);
  $: currentStored = selected === "wordmark" && detail.wordmark ? detail.wordmark : detail.primary;
  $: currentUrl = resolveStoredAsset(currentStored, "light", detail.title);
  $: filePrefix = detail.title + (selected === "wordmark" ? "_wordmark" : "");
  $: canonical = "https://svglogo.top/logo/" + detail.brandId;
  $: description =
    detail.title + " 矢量 Logo 下载，提供主标与组合标预览、SVG 与 PNG 下载及 SVG 源码复制，品牌标识收录于 SVGLOGO。";

  function selectVariant(next: "primary" | "wordmark") {
    selected = next;
  }

  function showResultError(action: string) {
    toast.error(action + "失败", { description: detail.title });
  }

  async function downloadSvg() {
    if (busy) return;
    busy = "svg";
    try {
      const svgText = await getSvgContent(currentUrl);
      if (!svgText?.trim().startsWith("<svg")) throw new Error("Invalid SVG");
      triggerDownload(
        new Blob([svgText], { type: "image/svg+xml;charset=utf-8" }),
        filePrefix + ".svg",
      );
      toast.success("已开始下载 SVG", { description: detail.title + " · " + (selected === "wordmark" ? "组合标" : "主标") });
    } catch {
      showResultError("下载 SVG");
    } finally {
      busy = "";
    }
  }

  async function downloadPng() {
    if (busy) return;
    busy = "png";
    try {
      triggerDownload(await svgToPngBlob(currentUrl, { width: 512 }), filePrefix + ".png");
      toast.success("已开始下载 PNG", { description: detail.title + " · 透明底 512px 宽" });
    } catch {
      showResultError("下载 PNG");
    } finally {
      busy = "";
    }
  }

  async function copySvgCode() {
    if (busy) return;
    busy = "copy";
    try {
      const text = await getSvgContent(currentUrl);
      await clipboard(text);
      toast.success("已复制 SVG 源码", { description: detail.title + " · 原文件代码" });
    } catch {
      showResultError("复制 SVG");
    } finally {
      busy = "";
    }
  }

  async function copyDirectUrl() {
    if (busy) return;
    busy = "url";
    try {
      await clipboard(new URL(currentUrl, window.location.origin).href);
      toast.success("已复制文件直链", { description: detail.title });
    } catch {
      showResultError("复制链接");
    } finally {
      busy = "";
    }
  }
</script>

<svelte:head>
  <title>{detail.title} Logo 下载（SVG / PNG）- SVGLOGO</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={canonical} />
  <meta property="og:type" content="website" />
  <meta property="og:title" content={detail.title + " Logo SVG 下载 - SVGLOGO"} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonical} />
</svelte:head>

<Navbar currentPath="/" />

<div class="min-h-screen bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100">
  <div class="mx-auto max-w-screen-xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
    <nav aria-label="面包屑" class="mb-6 flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
      <a href="/" class="hover:text-neutral-900 dark:hover:text-white">首页</a>
      <span aria-hidden="true">/</span>
      <span>{detail.category}</span>
      <span aria-hidden="true">/</span>
      <span class="text-neutral-800 dark:text-neutral-200">{detail.title}</span>
    </nav>

    <header class="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div class="mb-2 flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            {detail.category}
          </span>
          <span class="inline-flex items-center rounded-full border border-neutral-200 px-2.5 py-0.5 font-mono text-xs text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
            ID: {detail.brandId}
          </span>
        </div>
        <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">{detail.title}</h1>
        <p class="mt-2 text-sm text-neutral-500 dark:text-neutral-400">{detail.titleEn}</p>
      </div>
      <a href={"/?search=" + encodeURIComponent(detail.title)} class={buttonClass("surface", "sm")}>
        在首页搜索该品牌
      </a>
    </header>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <section class="lg:col-span-2">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div class="inline-flex items-center gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800" role="group" aria-label="切换主标或组合标">
            <button
              type="button"
              aria-pressed={selected === "primary"}
              class={buttonClass(selected === "primary" ? "primary" : "ghost", "sm", "rounded-lg")}
              on:click={() => selectVariant("primary")}
            >
              <Icon name="sparkles" size={15} />
              主标（标识）
            </button>
            <button
              type="button"
              disabled={!hasWordmark}
              aria-pressed={selected === "wordmark"}
              class={buttonClass(selected === "wordmark" ? "primary" : "ghost", "sm", "rounded-lg")}
              on:click={() => selectVariant("wordmark")}
            >
              <Icon name="baseline" size={15} />
              组合标 / 横版
            </button>
          </div>

          <div class="inline-flex items-center gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800" role="group" aria-label="切换预览背景">
            <button
              type="button"
              aria-pressed={previewBg === "light"}
              class={buttonClass(previewBg === "light" ? "primary" : "ghost", "sm", "rounded-lg")}
              on:click={() => (previewBg = "light")}
            >
              浅色背景
            </button>
            <button
              type="button"
              aria-pressed={previewBg === "dark"}
              class={buttonClass(previewBg === "dark" ? "primary" : "ghost", "sm", "rounded-lg")}
              on:click={() => (previewBg = "dark")}
            >
              深色背景
            </button>
          </div>
        </div>

        <div
          class={
            "flex h-64 items-center justify-center rounded-2xl border p-8 transition-colors sm:h-80 " +
            (previewBg === "light"
              ? "border-neutral-200 bg-[radial-gradient(ellipse_at_center,#FFFFFF_0%,#F4F4F5_100%)]"
              : "border-neutral-700 bg-[radial-gradient(circle_at_center,#2A2C2D_0%,#1E2021_100%)]")
          }
        >
          <img
            src={currentUrl}
            alt={detail.title + (selected === "wordmark" ? " 组合标" : " 主标")}
            data-testid="preview-image"
            class="h-28 w-auto max-w-[85%] select-none object-contain sm:h-36"
            decoding="async"
          />
        </div>
        <p class="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
          当前展示：{selected === "wordmark" ? "组合标" : "主标"} · {previewBg === "light" ? "浅色背景" : "深色背景"}。预览背景仅用于检查对比度，下载文件保持原始透明底与配色。
        </p>

        {#if detail.previewNote}
          <p class="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
            {detail.previewNote}
          </p>
        {/if}

        <div class="mt-5 flex flex-wrap gap-2.5">
          <button type="button" disabled={Boolean(busy)} class={buttonClass("primary", "md")} on:click={downloadSvg}>
            <Icon name="download" size={16} />
            {busy === "svg" ? "准备下载…" : "下载 SVG"}
          </button>
          <button type="button" disabled={Boolean(busy)} class={buttonClass("surface", "md")} on:click={downloadPng}>
            <Icon name="download" size={16} />
            {busy === "png" ? "生成中…" : "下载 PNG"}
          </button>
          <button type="button" disabled={Boolean(busy)} class={buttonClass("surface", "md")} on:click={copySvgCode}>
            <Icon name="copy" size={16} />
            {busy === "copy" ? "复制中…" : "复制 SVG"}
          </button>
          <button type="button" disabled={Boolean(busy)} class={buttonClass("surface", "md")} on:click={copyDirectUrl}>
            <Icon name="link" size={16} />
            {busy === "url" ? "复制中…" : "复制文件直链"}
          </button>
        </div>
      </section>

      <aside class="space-y-4">
        <div class="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
          <h2 class="mb-3 text-sm font-semibold">品牌信息</h2>
          <dl class="space-y-2.5 text-xs">
            <div class="flex justify-between gap-3">
              <dt class="text-neutral-500 dark:text-neutral-400">中文名称</dt>
              <dd class="font-medium">{detail.title}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="shrink-0 text-neutral-500 dark:text-neutral-400">英文名称</dt>
              <dd class="text-right font-medium">{detail.titleEn}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-neutral-500 dark:text-neutral-400">所属分类</dt>
              <dd>{detail.category}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-neutral-500 dark:text-neutral-400">稳定标识</dt>
              <dd class="font-mono">{detail.brandId}</dd>
            </div>
            {#if detail.addedAt}
              <div class="flex justify-between gap-3">
                <dt class="text-neutral-500 dark:text-neutral-400">收录日期</dt>
                <dd>{detail.addedAt}</dd>
              </div>
            {/if}
          </dl>
        </div>

        <div class="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
          <h2 class="mb-3 text-sm font-semibold">官网与来源</h2>
          <div class="space-y-3 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            <p>
              素材收录自 SVGLOGO 矢量素材库，按库内原始 SVG 文件提供，未二次改色。品牌标识商标权利归原品牌方所有。
            </p>
            <p>正式商用或品牌联名前，建议对照品牌官网核对现行视觉规范。</p>
            {#if detail.url}
              <a
                href={detail.url}
                target="_blank"
                rel="noopener noreferrer"
                class={buttonClass("surface", "sm", "w-full")}
              >
                <Icon name="link" size={14} />
                访问品牌官网
              </a>
            {:else}
              <p class="text-neutral-500 dark:text-neutral-500">暂未收录可核验的品牌官网链接。</p>
            {/if}
          </div>
        </div>

        <div class="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
          <h2 class="mb-2 text-sm font-semibold">当前文件路径</h2>
          <code class="block break-all rounded-lg bg-neutral-50 px-2.5 py-2 font-mono text-[11px] text-neutral-600 dark:bg-neutral-800/70 dark:text-neutral-300">{currentUrl}</code>
        </div>

        {#if detail.note}
          <div class="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-800/40">
            <h2 class="mb-2 text-sm font-semibold">备注说明</h2>
            <p class="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">{detail.note}</p>
          </div>
        {/if}
      </aside>
    </div>

    <section class="mt-12 border-t border-neutral-200 pt-8 dark:border-neutral-800">
      <h2 class="mb-4 text-base font-semibold">全部试点品牌详情页（{data.pilots.length}）</h2>
      <div class="flex flex-wrap gap-2">
        {#each data.pilots as pilot}
          <a
            href={"/logo/" + pilot.brandId}
            aria-current={pilot.brandId === detail.brandId ? "page" : undefined}
            class={
              "inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-medium transition-colors " +
              (pilot.brandId === detail.brandId
                ? "bg-[#01B30B] text-white"
                : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700")
            }
          >
            {pilot.title}
          </a>
        {/each}
      </div>
    </section>
  </div>
</div>

<Footer />
