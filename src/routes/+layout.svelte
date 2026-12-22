<script lang="ts">
  /**
   * [INPUT]: 依赖全局 CSS、自研 theme 状态、轻量 Toaster、雪景层与像素雪人；可选依赖 PUBLIC_51LA_ID（vite envPrefix 注入）的 51LA 统计 SDK，复用共享动效时序。
   * [OUTPUT]: 对外提供站点根布局，挂载主题、全局提示、雪景氛围层与像素雪人、路由过渡与开发调参入口
   * [POS]: routes 的全局外壳，零阻塞入场动画；51LA 与 app.html 内的 Clarity/VibeCafé 并存，均非阻塞
   * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
   */
  import "../app.css";
  import { onMount } from "svelte";
  import { onNavigate } from "$app/navigation";
  import { dev } from "$app/environment";
  import { get } from "svelte/store";
  import { motionRate, motionTokens, surface } from "@/ui/motion";
  import type { ComponentType } from "svelte";
  import { syncThemeOnMount } from "@/utils/theme";
  import Toaster from "@/components/toaster.svelte";
  import SnowLayer from "@/ui/snowLayer.svelte";
  import Snowman from "@/ui/snowman.svelte";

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

  let Tuner: ComponentType | null = null;
  type RouteTransition = { finished: Promise<void>; skipTransition: () => void };
  let routeMotion: RouteTransition | undefined;

  onNavigate((navigation) => {
    const browserDocument = document as Document & {
      startViewTransition?: (update: () => Promise<void>) => RouteTransition;
    };
    const startTransition = browserDocument.startViewTransition?.bind(browserDocument);
    if (!startTransition || !navigation.from || !navigation.to ||
      navigation.from.url.pathname === navigation.to.url.pathname) return;
    routeMotion?.skipTransition();
    const root = document.documentElement;
    const tokens = get(motionTokens).page;
    const speed = tokens.speed / get(motionRate);
    root.dataset.motionRoute = "";
    root.style.setProperty("--motion-route-in", `${tokens.duration * speed}ms`);
    root.style.setProperty("--motion-route-out", `${120 * speed}ms`);
    root.style.setProperty("--motion-route-opacity", `${tokens.opacity * speed}ms`);
    root.style.setProperty("--motion-route-shift", `${navigation.type === "popstate" && (navigation.delta ?? 0) < 0 ? -tokens.offset : tokens.offset}px`);
    return new Promise<void>((resolve) => {
      const transition = startTransition(async () => {
        resolve();
        await navigation.complete;
      });
      routeMotion = transition;
      const cleanup = () => {
        resolve();
        if (routeMotion === transition) {
          delete root.dataset.motionRoute;
          routeMotion = undefined;
        }
      };
      void transition.finished.then(cleanup, cleanup);
    });
  });

  onMount(() => {
    syncThemeOnMount();
    load51La();
    if (dev) void import("virtual:motion-tuner").then((module) => (Tuner = module.default));
  });
</script>

<main class="min-h-[100dvh] w-full bg-white dark:bg-neutral-900">
  <div class="motion-page" use:surface={{ kind: "page" }}><slot /></div>
  <SnowLayer />
  <Snowman />
  <Toaster />
  {#if dev && Tuner}<svelte:component this={Tuner} />{/if}
</main>
