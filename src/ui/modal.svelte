<!--
  [INPUT]: 依赖原生 HTMLDialogElement、@/utils/cn 与外部 open/title/description 控制属性
  [OUTPUT]: 对外提供轻量可访问 Modal 对话框组件，零依赖替代 bits-ui Dialog 全家桶
  [POS]: ui 的唯一弹窗原语，被首页共享下载弹窗与 Admin 发布确认弹窗共同消费
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { cn } from "@/utils/cn";

  export let open = false;
  export let title = "";
  export let description = "";
  let className = "";
  export { className as class };

  const dispatch = createEventDispatcher<{ close: void }>();
  let dialogEl: HTMLDialogElement | undefined;

  $: if (dialogEl) {
    if (open && !dialogEl.open) dialogEl.showModal();
    else if (!open && dialogEl.open) dialogEl.close();
  }

  function close() {
    open = false;
    dispatch("close");
  }

  function handleBackdropClick(event: MouseEvent) {
    if (event.target === dialogEl) close();
  }
</script>

<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
<dialog
  bind:this={dialogEl}
  on:close={close}
  on:click={handleBackdropClick}
  class={cn(
    "m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-neutral-200 bg-white p-6 text-neutral-900 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-xs dark:border-neutral-800 dark:bg-neutral-900 dark:text-white",
    className,
  )}
>
  <div class="relative">
    <button
      type="button"
      on:click={close}
      aria-label="关闭弹窗"
      class="absolute -right-1 -top-1 rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    </button>
    {#if title}
      <h2 class="pr-8 text-lg font-semibold leading-none tracking-tight">{title}</h2>
    {/if}
    {#if description}
      <p class="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400">{description}</p>
    {/if}
    <slot />
  </div>
</dialog>
