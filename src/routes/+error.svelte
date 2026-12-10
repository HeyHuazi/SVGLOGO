<!--
  [INPUT]: 依赖 $app/stores 的 page、$app/navigation 的 goto 与 svelte 生命周期
  [OUTPUT]: 对外提供 SvelteKit 全局错误页，支持 404 倒计时回首页与插画拖拽彩蛋
  [POS]: routes 层的全局错误边界，承接 SvelteKit 异常
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import { onMount, onDestroy } from "svelte";
  import Navbar from "@/components/navbar.svelte";
  import Footer from "@/components/footer.svelte";

  let countdown = 6;
  let timer: ReturnType<typeof setInterval>;
  let dragging = false;
  let start = { x: 0, y: 0 };
  let pos = { x: 0, y: 0 };

  $: status = $page.status;
  $: config =
    status === 404
      ? { title: "页面走丢了", description: "您所访问的页面不存在" }
      : status >= 500
        ? { title: "服务器开小差了", description: "服务暂时不可用，请稍后重试" }
        : { title: "页面异常", description: $page.error?.message || "请求未能成功完成，请稍后重试" };

  function onPointerDown(e: PointerEvent) {
    dragging = true;
    start = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: PointerEvent) {
    if (dragging) pos = { x: e.clientX - start.x, y: e.clientY - start.y };
  }

  onMount(() => {
    if (status === 404) {
      timer = setInterval(() => {
        if (--countdown <= 0) {
          clearInterval(timer);
          goto("/");
        }
      }, 1000);
    }
  });
  onDestroy(() => clearInterval(timer));
</script>

<svelte:head>
  <title>{status} - {config.title} | SVGLOGO</title>
</svelte:head>

<Navbar currentPath={$page.url.pathname} />

<div class="w-full flex-1 bg-[#FAFAFA] dark:bg-neutral-900">
  <div class="mx-auto flex max-w-[1280px] flex-col items-center justify-center px-7 py-24 md:py-32">
    <div
      class="relative mb-4 cursor-grab touch-none select-none active:cursor-grabbing"
      on:pointerdown={onPointerDown}
      on:pointermove={onPointerMove}
      on:pointerup={() => (dragging = false)}
      on:pointercancel={() => (dragging = false)}
      style="transform: translate({pos.x}px, {pos.y}px); transition: transform {dragging ? '0s' : '0.2s'};"
      role="button"
      tabindex="0"
      aria-label="可拖拽的 404 图标"
    >
      <img
        src="/images/404.svg"
        alt="页面异常"
        class="w-[168px] flex-shrink-0 transition-transform duration-200 {dragging ? 'scale-110' : 'scale-100'}"
        draggable="false"
      />
      <p class="mt-2 text-center text-xs text-neutral-400">试试拖拽我 👆</p>
    </div>

    <p class="mb-1 text-[20px] font-medium leading-7 text-black dark:text-white">{config.title}</p>
    <p class="mb-2 text-sm leading-5 text-[#4B5563] dark:text-neutral-400">{config.description}</p>
    {#if status === 404}
      <p class="mb-6 text-xs text-neutral-400 dark:text-neutral-500">{countdown}秒后将返回首页</p>
    {:else}
      <div class="mb-6"></div>
    {/if}

    <a
      href="/"
      class="flex h-8 items-center justify-center rounded-[10px] bg-[#01B30B] px-4 text-xs font-medium text-white shadow-[#FFFFFF40_0px_0.5px_0px_inset,#0A0A0B08_0px_-1px_0px_inset,#007D0559_0px_2px_5px_-2px,#0A0A0B12_0px_0.5px_0px,#0A0A0B03_0px_9px_5px_-2px,#0A0A0B05_0px_5px_4px_-1px,#0A0A0B0A_0px_2px_3px_-1px,#007D05_0px_0px_0px_0.5px] transition-colors duration-150 [text-shadow:#0A0A0B26_0px_0.5px_0px] hover:bg-[#02A50C]"
    >
      返回首页
    </a>
  </div>
</div>

<Footer />
