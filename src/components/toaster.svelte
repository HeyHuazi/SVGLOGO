<!--
  [INPUT]: 依赖 @/utils/toast 的 toasts 与 dismissToast，复用共享动效时序。
  [OUTPUT]: 对外提供 Toaster 右下角轻提示容器，支持深浅色模式与点击关闭
  [POS]: components 的全局提示视图，挂载于根布局 +layout.svelte
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { overlayIn, overlayOut, surface, layout } from "@/ui/motion";
  import { toasts, dismissToast } from "@/utils/toast";
</script>

  <div
    use:layout={"toast"}
    class="fixed bottom-4 right-4 z-[100] flex w-[340px] max-w-[calc(100vw-2rem)] flex-col gap-2"
    role="status"
    aria-live="polite"
  >
    {#each $toasts as item (item.id)}
      <button
        use:surface={{ kind: "toast" }}
        in:overlayIn|local={{ kind: "toast" }}
        out:overlayOut|local={{ kind: "toast" }}
        type="button"
        on:click={() => dismissToast(item.id)}
        class="flex w-full items-start gap-2.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-left shadow-lg transition-all dark:border-neutral-800 dark:bg-neutral-900"
      >
        <span
          class="mt-1 h-2 w-2 shrink-0 rounded-full {item.kind === 'error'
            ? 'bg-red-500'
            : item.kind === 'success'
              ? 'bg-[#06B30C]'
              : 'bg-neutral-400'}"
        ></span>
        <span class="min-w-0 flex-1">
          <span class="block text-sm font-medium text-neutral-900 dark:text-white">{item.title}</span>
          {#if item.description}
            <span class="mt-0.5 block truncate font-mono text-xs text-neutral-500 dark:text-neutral-400">
              {item.description}
            </span>
          {/if}
        </span>
      </button>
    {/each}
  </div>
