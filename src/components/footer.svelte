<script lang="ts">
  /**
   * [INPUT]: 依赖 @/config/links 友链配置、/api/visitor-count 接口与外部 DOM 绑定
   * [OUTPUT]: 对外提供站点 Footer，复用静态 logo.svg 展示版权、导航、友链与访问量
   * [POS]: components 的页脚组件，被首页、关于页与错误页复用
   * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
   */
  import { onMount } from "svelte";
  import { friendLinks } from "@/config/links";

  export let element: HTMLElement | undefined = undefined;

  const currentYear = new Date().getFullYear();
  const navLinks = [
    { name: "首页", url: "/" },
    { name: "关于", url: "/about" },
    { name: "赞助支持", url: "https://afdian.com/a/heyhuazi", external: true },
    {
      name: "交换友链",
      url: "https://full-avatar-ae8.notion.site/33b8b338846a8042ab06dbd6add9fae6?pvs=105",
      external: true,
    },
  ];
  let visitorCount = "";

  onMount(() => {
    const loadCount = async () => {
      try {
        const res = await fetch("/api/visitor-count");
        if (res.ok) visitorCount = (await res.json()).count || "";
      } catch {}
    };
    if ("requestIdleCallback" in window) requestIdleCallback(loadCount, { timeout: 2500 });
    else setTimeout(loadCount, 600);
  });
</script>

<footer
  bind:this={element}
  class="relative z-[60] border-t border-[#E5E5E580] bg-[#F0F0F0] dark:border-neutral-800 dark:bg-neutral-900"
>
  <div class="mx-auto flex max-w-[1280px] flex-col gap-6 px-[28px] py-[30px]">
    <div class="flex flex-col justify-between gap-6 md:flex-row">
      <div class="flex flex-col gap-2">
        <div class="flex h-7 items-center gap-1.5">
          <img src="/images/logo.svg" alt="SVGLOGO" width="26" height="26" loading="lazy" class="h-[26px] w-[26px]" />
          <span class="text-sm font-bold leading-4 text-black dark:text-white">SVGLOGO</span>
        </div>
        <p class="max-w-[384px] text-xs leading-[1.625] text-[#737373] dark:text-neutral-400">
          专注收录国内矢量 LOGO，为设计师和开发者提供高质量的品牌标识资源。
        </p>
        <div class="flex flex-wrap items-center gap-2 text-xs leading-[1.625] text-[#737373] dark:text-neutral-400">
          <span>© 2024-{currentYear} .</span>
          {#if visitorCount}
            <span>网站总访问量：{visitorCount}</span>
          {/if}
          <span class="inline-flex items-center gap-1">
            由
            <img src="https://www.huazi.space/huazi.jpg" alt="Huazi" width="16" height="16" loading="lazy" class="h-4 w-4 rounded-full object-cover" />
            <a href="https://huazi.space/" target="_blank" rel="noopener noreferrer" class="transition-colors hover:text-black dark:hover:text-white">Huazi</a>
            建造
          </span>
        </div>
      </div>

      <div class="flex w-[360px] flex-col items-start justify-center gap-2">
        <span class="flex h-7 items-center text-sm font-bold leading-4 text-black dark:text-white">导航</span>
        <div class="flex gap-[14px]">
          {#each navLinks as link}
            <a
              href={link.url}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noopener noreferrer" : undefined}
              class="text-xs leading-[1.625] text-[#737373] transition-colors hover:text-black dark:text-neutral-400 dark:hover:text-white"
            >
              {link.name}
            </a>
          {/each}
        </div>
      </div>
    </div>

    <div class="flex flex-wrap justify-center gap-3">
      {#each friendLinks as link}
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          class="text-[10px] leading-[1.625] text-[#3F3F3F] transition-colors hover:text-black dark:text-neutral-400 dark:hover:text-white"
        >
          {link.name}
        </a>
      {/each}
    </div>
  </div>
</footer>
