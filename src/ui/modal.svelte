<!--
  [INPUT]: 依赖原生 HTMLDialogElement、@/utils/cn、@/ui/styles 与外部 open/title/description 控制属性，复用共享动效时序。
  [OUTPUT]: 对外提供轻量可访问 Modal 对话框组件，零依赖替代 bits-ui Dialog 全家桶
  [POS]: ui 的唯一弹窗原语，被首页共享下载弹窗与 Admin 发布确认弹窗共同消费
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { createEventDispatcher, tick } from "svelte";
  import { cn } from "@/utils/cn";
  import { buttonClass } from "./styles";
  import { overlayIn, overlayOut, surface } from "./motion";

  export let open = false;
  export let title = "";
  export let description = "";
  let className = "";
  export { className as class };

  const dispatch = createEventDispatcher<{ close: void }>();
  let dialogEl: HTMLDialogElement | undefined;

  let visible = false;
  let internalClose = false;

  $: if (dialogEl) syncDialog(dialogEl, open);

  async function syncDialog(dialog: HTMLDialogElement, nextOpen: boolean) {
    visible = nextOpen;
    if (!nextOpen || dialog.open) return;
    await tick();
    if (open && dialog.isConnected && !dialog.open) dialog.showModal();
  }

  function close() {
    open = false;
  }

  function finishClose() {
    if (open || !dialogEl?.open) return;
    internalClose = true;
    dialogEl.close();
    dispatch("close");
  }

  function nativeClose() {
    if (internalClose) {
      internalClose = false;
      return;
    }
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
  on:close={nativeClose}
  on:cancel|preventDefault={close}
  data-motion-modal
  data-motion-closing={!open ? "" : undefined}
  class:motion-modal-open={open}
  on:click={handleBackdropClick}
  class={cn(
    "m-auto w-[calc(100%-2rem)] max-w-lg max-h-[calc(100%-2rem)] overflow-visible bg-transparent p-0 text-neutral-900 backdrop:bg-black/60 dark:text-white",
    className,
  )}
>
  {#if visible}
    <div class="motion-dialog-content max-h-[calc(100dvh-2rem)] overflow-auto rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
      use:surface={{ kind: "panel" }}
      in:overlayIn|local={{ kind: "panel" }}
      out:overlayOut|local={{ kind: "panel" }}
      on:outroend={finishClose}
    >
      <div class="relative motion-dialog-inner">
        <button
          type="button"
          on:click={close}
          aria-label="关闭弹窗"
          class={buttonClass("icon", "sm", "absolute -right-1 -top-1")}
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
    </div>
  {/if}
</dialog>
