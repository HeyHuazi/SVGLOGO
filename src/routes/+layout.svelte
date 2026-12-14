<script lang="ts">
  /**
   * [INPUT]: 依赖全局 CSS、自研 theme 状态与轻量 Toaster 组件；可选依赖 PUBLIC_51LA_ID（vite envPrefix 注入）的 51LA 统计 SDK
   * [OUTPUT]: 对外提供站点根布局，挂载主题同步、可选 51LA 统计加载与全局轻提示
   * [POS]: routes 的全局外壳，零阻塞入场动画；51LA 与 app.html 内的 Clarity/VibeCafé 并存，均非阻塞
   * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
   */
  import "../app.css";
  import { onMount } from "svelte";
  import { syncThemeOnMount } from "@/utils/theme";
  import Toaster from "@/components/toaster.svelte";

  /** 51LA SDK 注入 window 的最小类型（仅 init，够用即可） */
  interface LaSdk {
    init: (options: { id: string; ck: string }) => void;
  }

  /** 动态加载 51LA 统计；未配置 PUBLIC_51LA_ID 时完全跳过 */
  function load51La(): void {
    const id = (import.meta.env.PUBLIC_51LA_ID ?? "") as string;
    if (!id) return;

    const script = document.createElement("script");
    script.charset = "UTF-8";
    script.id = "LA_COLLECT";
    script.src = "https://sdk.51.la/js-sdk-pro.min.js";
    script.async = true;
    script.onload = () => {
      const la = (window as { LA?: LaSdk }).LA;
      la?.init({ id, ck: id });
    };
    document.head.appendChild(script);
  }

  onMount(() => {
    syncThemeOnMount();
    load51La();
  });
</script>

<main class="min-h-[100dvh] w-full bg-white dark:bg-neutral-900">
  <slot />
  <Toaster />
</main>
