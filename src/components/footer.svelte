<script lang="ts">
  /**
   * [INPUT]: 依赖 @/config/links 导航与友链配置及外部 DOM 绑定
   * [OUTPUT]: 对外提供站点 Footer，复用静态 logo.svg 展示版权、导航与友链
   * [POS]: components 的页脚组件，被首页、关于页与错误页复用
   * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
   */
  import { footerNavLinks, friendLinks } from "@/config/links";

  export let element: HTMLElement | undefined = undefined;

  const currentYear = new Date().getFullYear();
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
          <span class="inline-flex items-center gap-1">
            由
            <img src="/images/huazi.jpg" alt="Huazi" width="16" height="16" loading="lazy" class="h-4 w-4 rounded-full object-cover" />
            <a href="https://huazi.space/" target="_blank" rel="noopener noreferrer" class="transition-colors hover:text-black dark:hover:text-white">Huazi</a>
            建造
          </span>
        </div>
      </div>

      <div class="flex w-[360px] flex-col items-start justify-center gap-2">
        <span class="flex h-7 items-center text-sm font-bold leading-4 text-black dark:text-white">导航</span>
        <div class="flex gap-[14px]">
          {#each footerNavLinks as link}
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
