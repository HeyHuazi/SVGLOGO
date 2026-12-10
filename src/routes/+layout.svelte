<script lang="ts">
  /**
   * [INPUT]: 依赖全局 CSS、自研 theme 状态与轻量 Toaster 组件
   * [OUTPUT]: 对外提供站点根布局，挂载主题同步与全局轻提示
   * [POS]: routes 的全局外壳，零第三方运行时依赖、零阻塞入场动画
   * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
   */
  import "../app.css";
  import { onMount } from "svelte";
  import { syncThemeOnMount } from "@/utils/theme";
  import Toaster from "@/components/toaster.svelte";

  onMount(syncThemeOnMount);
</script>

<main class="min-h-[100dvh] w-full bg-white dark:bg-neutral-900">
  <slot />
  <Toaster />
</main>
