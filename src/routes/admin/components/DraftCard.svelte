<!--
  [INPUT]: 依赖 routes/admin/types 的变体品牌草稿、types/assets 资源枚举、分类数据、svg-layout 只读诊断与父页面资源/元数据回调，复用共享动效时序。
  [OUTPUT]: 对外提供单品牌草稿编辑卡，编辑 single/themed 主 Logo、可选 Wordmark、槽位互换、冲突转更新、元数据与折叠的高级文件名/写入路径，并展示留白诊断
  [POS]: routes/admin/components 的草稿编辑单元；操作类型由显式既有品牌目标派生，普通流程只填元数据，高级字段仅在异常时展开
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { enter, overlayIn, overlayOut, surface, motionTokens, motionRate, settleCurve } from "@/ui/motion";
  import { listVariantValues, type AssetVariant } from "@/types/assets";
  import AdminIcon from "./AdminIcon.svelte";
  import type { AdminCategory, Draft, ExistingAsset, SvgResource } from "../types";
  import type { AiSuggestion } from "../lib/admin-api";
  import { diagnoseSvgLayout, layoutHint, type SvgLayoutDiagnostic } from "../lib/svg-layout";

  export let draft: Draft;
  export let index: number;
  export let errors: string[];
  export let categories: AdminCategory[];
  export let updateDraft: (id: string, patch: Partial<Draft>) => void;
  export let updateResourceFilename: (id: string, role: "primary" | "wordmark", slot: "single" | "light" | "dark", filename: string) => void;
  export let chooseResource: (id: string, role: "primary" | "wordmark", mode: "single" | "themed", event: Event) => void;
  export let removeWordmark: (id: string) => void;
  export let convertToUpdate: (id: string, asset: ExistingAsset) => void;
  export let swapSlots: (id: string) => void;
  export let removeDraft: (id: string) => void;
  export let requestSuggestions: (id: string) => void;
  export let suggestions: AiSuggestion | undefined;
  export let suggesting: boolean;
  export let conflictTarget: ExistingAsset | null = null;

  $: titleError = errors.some((e) => e.includes("展示名称"));
  $: fileIssues = errors.some((e) => e.includes("文件名"));
  $: primaryError = errors.some((e) => e.startsWith("主 Logo") || e.includes("主 Logo文件名"));
  $: wordmarkError = Boolean(draft.wordmark) && errors.some((e) => e.startsWith("Wordmark") || e.includes("Wordmark文件名"));
  $: urlError = errors.some((e) => e.includes("官网地址"));
  $: fileCount = listVariantValues(draft.primary).length + (draft.wordmark ? listVariantValues(draft.wordmark).length : 0);

  let advancedOverride: boolean | null = null;
  $: advancedVisible = advancedOverride ?? fileIssues;

  let diagnostics = new Map<File, SvgLayoutDiagnostic | null>();
  $: trackDiagnostics([...listVariantValues(draft.primary), ...(draft.wordmark ? listVariantValues(draft.wordmark) : [])]);
  function trackDiagnostics(resources: SvgResource[]) {
    for (const item of resources) {
      if (diagnostics.has(item.file)) continue;
      diagnostics.set(item.file, null);
      diagnoseSvgLayout(item.file).then((r) => { diagnostics.set(item.file, r); diagnostics = diagnostics; }).catch(() => { diagnostics.set(item.file, null); diagnostics = diagnostics; });
    }
  }

  const toneClass: Record<string, string> = { neutral: "text-neutral-500 dark:text-neutral-400", amber: "text-amber-600 dark:text-amber-400", red: "text-red-600 dark:text-red-400" };
  const categoryName = (folder: string) => categories.find((i) => i.folder === folder)?.name ?? folder;
  const fieldClass = (invalid = false) => `admin-field ${invalid ? "admin-field-error" : ""}`;
  const displayFilename = (f: string) => f.replace(/\.svg$/iu, "");
  const toFullFilename = (v: string) => (/\.svg$/iu.test(v.trim()) ? v.trim() : `${v.trim()}.svg`);
  const hintFor = (file: File) => layoutHint(diagnostics.get(file)) ?? { text: "", tone: "neutral" as const };
  const slotEntries = (v: AssetVariant<SvgResource>) =>
    v.kind === "single"
      ? [{ slot: "single" as const, label: "单一版本", resource: v.file }]
      : [{ slot: "light" as const, label: "亮色界面使用", resource: v.light }, { slot: "dark" as const, label: "暗色界面使用", resource: v.dark }];

  $: suggestionFields = suggestions ? [suggestions.title, suggestions.category, suggestions.url].filter(Boolean) : [];
</script>

<article class="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm shadow-black/[0.02] dark:border-neutral-800 dark:bg-neutral-800">
  <header class="flex flex-col gap-3 border-b border-neutral-100 px-4 py-3.5 dark:border-neutral-800 sm:flex-row sm:items-center sm:justify-between">
    <div class="flex min-w-0 items-center gap-3">
      <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 font-mono text-xs font-semibold text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">{index + 1}</span>
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="truncate text-sm font-semibold">{draft.title || "未命名品牌"}</h3>
          <span class:badge-update={draft.operation === "update"} class="admin-badge">{draft.operation === "update" ? "更新" : "新增"}</span>
          <span class:status-error={errors.length} class="status-badge">
            {#if errors.length}<AdminIcon name="alert-circle" size={13} />需修正{:else}<AdminIcon name="check-circle" size={13} />可入库{/if}
          </span>
        </div>
        <p class="mt-0.5 text-xs text-neutral-400">{fileCount} 个 SVG · {draft.primary.kind === "themed" ? "主题主 Logo" : "单一主 Logo"}{draft.wordmark ? " + Wordmark" : ""}</p>
      </div>
    </div>
    {#if draft.operation === "add"}
      <button type="button" on:click={() => requestSuggestions(draft.id)} disabled={suggesting} title="AI 建议标题、分类与官网，需人工确认" class="admin-secondary-button shrink-0 self-end text-xs sm:self-auto">
        <AdminIcon name="sparkles" size={14} />{suggesting ? "分析中…" : "AI 建议"}
      </button>
    {/if}
    <button type="button" aria-label={`移除 ${draft.title || "未命名品牌"} 草稿`} on:click={() => removeDraft(draft.id)} class="admin-icon-button self-end text-neutral-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-900 dark:hover:bg-red-950/30 sm:self-auto">
      <AdminIcon name="trash-2" size={16} />
    </button>
  </header>

  <div class="grid gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(360px,1.25fr)]">
    {#each [{ role: "primary", variant: draft.primary, invalid: primaryError }, { role: "wordmark", variant: draft.wordmark, invalid: wordmarkError }] as slot (slot.role)}
      <section class:resource-error={slot.invalid} class="resource-card">
        <div class="mb-2.5 flex items-center justify-between gap-3">
          <span class="flex items-center gap-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-300">
            {#if slot.role === "primary"}<AdminIcon name="file-image" size={14} />主 Logo{:else}<AdminIcon name="type" size={14} />Wordmark <span class="font-normal text-neutral-400">可选</span>{/if}
          </span>
          {#if slot.role === "primary"}
            <span class="admin-badge">{draft.primary.kind === "themed" ? "亮暗双版本" : "单一版本"}</span>
          {:else if draft.wordmark}
            <span class="flex items-center gap-3">
              <button type="button" on:click={() => swapSlots(draft.id)} class="flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200" title="两个槽位内容对调，文件名按新角色自动重派生"><AdminIcon name="arrow-left-right" size={13} />与主 Logo 互换</button>
              <button type="button" on:click={() => removeWordmark(draft.id)} class="text-xs font-medium text-red-500 hover:text-red-700">移除关联</button>
            </span>
          {/if}
        </div>

        {#if slot.variant}
          <div use:surface={{ kind: "accordion" }} in:enter|local={{ kind: "accordion" }} class="grid gap-3" class:grid-cols-2={slot.variant.kind === "themed"}>
            {#each slotEntries(slot.variant) as entry}
              {@const hint = hintFor(entry.resource.file)}
              <div>
                <p class="mb-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">{entry.label}</p>
                <div class="asset-preview" class:bg-neutral-800={entry.slot === "dark"}>
                  {#key entry.resource.preview}<img use:surface={{ kind: "page" }} in:enter|local={{ kind: "page" }} src={entry.resource.preview} alt={`${draft.title} ${entry.label}`} class="max-h-full max-w-full" />{/key}
                </div>
                {#if hint.text}<p use:surface={{ kind: "accordion" }} in:overlayIn|local={{ kind: "accordion" }} out:overlayOut|local={{ kind: "accordion" }} class="mt-1.5 text-[11px] leading-4 {toneClass[hint.tone]}">{hint.text}</p>{/if}
              </div>
            {/each}
          </div>
        {:else}
          <div use:surface={{ kind: "accordion" }} in:enter|local={{ kind: "accordion" }} class="wordmark-empty"><AdminIcon name="upload" size={18} /><span class="font-medium text-neutral-700 dark:text-neutral-200">添加关联 Wordmark</span><span>可选择单一版本或完整 light/dark 对</span></div>
        {/if}

        <div class="mt-3 grid grid-cols-2 gap-2">
          {#each [{ mode: "single", label: "单一版本", multi: false }, { mode: "themed", label: "亮暗双版本", multi: true }] as opt}
            <label class="admin-secondary-button cursor-pointer justify-center text-xs">
              {slot.variant ? "替换" : "添加"}{opt.label}
              <input class="sr-only" type="file" accept=".svg,image/svg+xml" multiple={opt.multi} on:change={(e) => chooseResource(draft.id, slot.role === "primary" ? "primary" : "wordmark", opt.mode === "single" ? "single" : "themed", e)} />
            </label>
          {/each}
        </div>
      </section>
    {/each}

    <section class="content-start">
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="admin-label">展示名称<input value={draft.title} on:input={(e) => updateDraft(draft.id, { title: e.currentTarget.value })} placeholder="网站中展示的品牌名称" class={fieldClass(titleError)} /></label>
        <label class="admin-label">分类<select value={draft.category} disabled={draft.operation === "update"} on:change={(e) => updateDraft(draft.id, { category: e.currentTarget.value })} class="admin-field">{#each categories as c}<option value={c.folder}>{c.name}</option>{/each}</select></label>
        <label class="admin-label">官网 <span class="font-normal text-neutral-400">可选</span>
          <span class="relative flex items-center"><AdminIcon name="link-2" size={14} class="pointer-events-none absolute left-3 text-neutral-400" /><input value={draft.url} on:input={(e) => updateDraft(draft.id, { url: e.currentTarget.value })} placeholder="https://example.com" class={`${fieldClass(urlError)} !mt-0 pl-9`} /></span>
        </label>
        <label class="admin-label">贡献者 <span class="font-normal text-neutral-400">可选</span><input value={draft.contributor} on:input={(e) => updateDraft(draft.id, { contributor: e.currentTarget.value })} placeholder="GitHub 用户名或署名" class="admin-field" /></label>
      </div>

      {#if suggestions}
        <div use:surface={{ kind: "accordion" }} in:overlayIn|local={{ kind: "accordion" }} out:overlayOut|local={{ kind: "accordion" }} class="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3 dark:border-sky-900/60 dark:bg-sky-950/25">
          <p class="mb-2 flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300"><AdminIcon name="sparkles" size={14} />AI 建议（需确认后生效）</p>
          <ul class="space-y-1.5 text-xs text-sky-800 dark:text-sky-200">
            {#if suggestions.title && suggestions.title !== draft.title}
              <li use:surface={{ kind: "list", index: 0 }} transition:enter|local={{ kind: "list", index: 0, height: true }} class="flex items-center justify-between gap-2"><span>标题 → <b>{suggestions.title}</b></span><button type="button" class="shrink-0 font-medium text-sky-600 hover:underline dark:text-sky-400" on:click={() => updateDraft(draft.id, { title: String(suggestions?.title) })}>应用</button></li>
            {/if}
            {#if suggestions.category && suggestions.category !== draft.category}
              <li use:surface={{ kind: "list", index: 1 }} transition:enter|local={{ kind: "list", index: 1, height: true }} class="flex items-center justify-between gap-2"><span>分类 → <b>{categoryName(suggestions.category)}</b></span><button type="button" class="shrink-0 font-medium text-sky-600 hover:underline dark:text-sky-400" on:click={() => updateDraft(draft.id, { category: String(suggestions?.category) })}>应用</button></li>
            {/if}
            {#if suggestions.url && suggestions.url !== draft.url}
              <li use:surface={{ kind: "list", index: 2 }} transition:enter|local={{ kind: "list", index: 2, height: true }} class="flex items-center justify-between gap-2"><span class="truncate">官网 → <b>{suggestions.url}</b></span><button type="button" class="shrink-0 font-medium text-sky-600 hover:underline dark:text-sky-400" on:click={() => updateDraft(draft.id, { url: String(suggestions?.url) })}>应用</button></li>
            {/if}
            {#if !suggestionFields.length}<li class="text-sky-700/70 dark:text-sky-300/70">暂无可采纳的差异建议。</li>{/if}
          </ul>
        </div>
      {/if}

      <button type="button" on:click={() => (advancedOverride = !advancedVisible)} class="mt-4 flex w-full items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 transition hover:text-neutral-600 dark:bg-neutral-900/70 dark:hover:text-neutral-300" aria-expanded={advancedVisible}>
        <span>高级选项（文件名与写入位置）{fileIssues ? " · 需要修正" : ""}</span>
        <span style="transition-duration: {$motionTokens.accordion.duration * $motionTokens.accordion.speed / $motionRate}ms; transition-timing-function: {settleCurve}" class="transition-transform {advancedVisible ? 'rotate-180' : ''}">
          <AdminIcon name="chevron-down" size={14} />
        </span>
      </button>

      {#if advancedVisible}
        <div use:surface={{ kind: "accordion" }} in:overlayIn|local={{ kind: "accordion" }} out:overlayOut|local={{ kind: "accordion" }} class="mt-2 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-900/70">
          <div class="grid gap-2 sm:grid-cols-2">
            {#each slotEntries(draft.primary) as entry}
              <label class="admin-label">主 Logo · {entry.label}<input value={displayFilename(entry.resource.filename)} on:input={(e) => updateResourceFilename(draft.id, "primary", entry.slot, toFullFilename(e.currentTarget.value))} class={fieldClass(primaryError)} /></label>
            {/each}
            {#if draft.wordmark}
              {#each slotEntries(draft.wordmark) as entry}
                <label class="admin-label">Wordmark · {entry.label}<input value={displayFilename(entry.resource.filename)} on:input={(e) => updateResourceFilename(draft.id, "wordmark", entry.slot, toFullFilename(e.currentTarget.value))} class={fieldClass(wordmarkError)} /></label>
              {/each}
            {/if}
          </div>
          <p class="mb-2 mt-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">写入位置</p>
          {#each listVariantValues(draft.primary) as item}<code class="block break-all text-xs text-neutral-600 dark:text-neutral-300">static/library/{draft.category}/{item.filename}</code>{/each}
          {#if draft.wordmark}{#each listVariantValues(draft.wordmark) as item}<code class="mt-1 block break-all text-xs text-emerald-600 dark:text-emerald-400">static/library/{draft.category}/{item.filename}</code>{/each}{/if}
        </div>
      {/if}

      {#if errors.length}
        <div use:surface={{ kind: "accordion" }} in:overlayIn|local={{ kind: "accordion" }} out:overlayOut|local={{ kind: "accordion" }} class="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/70 dark:bg-red-950/25">
          <p class="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-300"><AdminIcon name="alert-circle" size={14} />入库前需要修正</p>
          <ul class="space-y-1 text-xs text-red-600 dark:text-red-400">{#each errors as error}<li>• {error}</li>{/each}</ul>
          {#if conflictTarget && draft.operation === "add"}
            <button use:surface={{ kind: "toast" }} transition:enter|local={{ kind: "toast", height: true }} type="button" on:click={() => convertToUpdate(draft.id, conflictTarget)} class="mt-2.5 flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:border-red-300 hover:bg-red-50 dark:border-red-900/60 dark:bg-neutral-900 dark:text-red-400 dark:hover:bg-red-950/30">
              <AdminIcon name="refresh-cw" size={13} />转为更新“{conflictTarget.title}”（{categoryName(conflictTarget.category)}）
            </button>
          {/if}
        </div>
      {/if}
    </section>
  </div>
</article>
