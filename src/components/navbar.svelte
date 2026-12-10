<!--
  [INPUT]: 依赖 SvelteKit dev 标识、@/utils/cn、@/utils/theme 与 @/ui/styles 导航样式
  [OUTPUT]: 对外提供 Navbar 主导航组件，复用静态 logo.svg 消除重复内联矢量
  [POS]: components 层的主导航，被首页、关于页、错误页与后台消费
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  export let currentPath: string;

  import { dev } from "$app/environment";
  import { onMount } from "svelte";
  import { cn } from "@/utils/cn";
  import { toggleMode, mode } from "@/utils/theme";
  import { navLinkStyles, navCtaStyles } from "@/ui/styles";
  import GithubStarButton from "@/components/githubStarButton.svelte";

  let stars: number | null = null;
  let menuOpen = false;

  const navLinks = [
    { name: "首页", url: "/", external: false },
    { name: "关于", url: "/about", external: false },
    { name: "赞助支持", url: "https://afdian.com/a/heyhuazi", external: true },
    ...(dev ? [{ name: "后台", url: "/admin", external: false }] : []),
  ];

  const closeMenu = () => (menuOpen = false);

  onMount(() => {
    const loadStars = async () => {
      try {
        const res = await fetch("https://api.github.com/repos/HeyHuazi/SVGLOGO");
        if (res.ok) stars = (await res.json()).stargazers_count;
      } catch {}
    };
    if ("requestIdleCallback" in window) requestIdleCallback(loadStars, { timeout: 2000 });
    else setTimeout(loadStars, 500);
  });
</script>

<nav class="sticky top-0 z-50 w-full bg-[#FAFAFA]/95 backdrop-blur-md dark:bg-neutral-900/95">
  <div class="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between px-5 md:h-20 md:px-7">
    <div class="hidden items-center gap-4 md:flex">
      {#each navLinks as link}
        <a
          href={link.url}
          target={link.external ? "_blank" : undefined}
          rel={link.external ? "noopener noreferrer" : undefined}
          class={cn(navLinkStyles, currentPath === link.url && "text-neutral-900 dark:text-white")}
        >
          {link.name}
        </a>
      {/each}
    </div>

    <a href="/" aria-label="返回 SVGLOGO 首页" class="flex-shrink-0 transition-transform duration-300 hover:rotate-[-8deg]" on:click={closeMenu}>
      <img src="/images/logo.svg" alt="SVGLOGO" width="46" height="46" class="h-10 w-10 md:h-[46px] md:w-[46px]" />
    </a>

    <div class="flex items-center gap-2 md:gap-4">
      <GithubStarButton {stars} className="hidden md:flex" />

      <button
        data-tally-open="3qOv78"
        data-tally-align-left="1"
        data-tally-hide-title="1"
        data-tally-overlay="1"
        aria-label="提交图标"
        class={cn(navCtaStyles, "hidden md:flex")}
      >
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="flex-shrink-0">
          <polyline points="7.25 5.75 10 3 12.75 5.75" /><line x1="10" y1="13" x2="10" y2="3" />
          <path d="m6,9.07c-1.216.268-2.168,1.277-2.328,2.557l-.25,2c-.224,1.791,1.172,3.372,2.977,3.372h7.203c1.804,0,3.201-1.582,2.977-3.372l-.25-2c-.16-1.281-1.113-2.289-2.328-2.557" />
        </svg>
        <span>提交图标</span>
      </button>

      <button
        on:click={toggleMode}
        aria-label="切换深色模式"
        class="flex h-8 w-8 items-center justify-center rounded-[10px] bg-white shadow-[#0A0A0B08_0px_-1px_0px_inset,#0A0A0B12_0px_0.5px_0px,#0A0A0B03_0px_9px_5px_-2px,#0A0A0B05_0px_5px_4px_-1px,#0A0A0B0A_0px_2px_3px_-1px,#0A0A0B1A_0px_0px_0px_0.5px] transition-colors duration-150 hover:bg-neutral-50 dark:bg-neutral-800 dark:hover:bg-neutral-700"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#505355" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="dark:stroke-neutral-400">
          {#if $mode === "light"}
            <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2M20 12h2m-15.66 5.66-1.41 1.41M19.07 4.93l-1.41 1.41" />
          {:else}
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          {/if}
        </svg>
      </button>

      <button
        on:click={() => (menuOpen = !menuOpen)}
        aria-label={menuOpen ? "关闭菜单" : "打开菜单"}
        class="flex h-8 w-8 items-center justify-center rounded-[10px] bg-white shadow-[#0A0A0B08_0px_-1px_0px_inset,#0A0A0B12_0px_0.5px_0px,#0A0A0B03_0px_9px_5px_-2px,#0A0A0B05_0px_5px_4px_-1px,#0A0A0B0A_0px_2px_3px_-1px,#0A0A0B1A_0px_0px_0px_0.5px] transition-colors duration-150 hover:bg-neutral-50 dark:bg-neutral-800 dark:hover:bg-neutral-700 md:hidden"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#505355" stroke-width="2" stroke-linecap="round" class="dark:stroke-neutral-400">
          {#if menuOpen}
            <path d="M18 6 6 18M6 6l12 12" />
          {:else}
            <path d="M4 6h16M4 12h16M4 18h16" />
          {/if}
        </svg>
      </button>
    </div>
  </div>

  {#if menuOpen}
    <div class="border-t border-neutral-200/50 dark:border-neutral-800 md:hidden">
      <div class="mx-auto flex max-w-[1280px] flex-col gap-1 px-5 py-3">
        {#each navLinks as link}
          <a
            href={link.url}
            target={link.external ? "_blank" : undefined}
            rel={link.external ? "noopener noreferrer" : undefined}
            on:click={closeMenu}
            class={cn(
              "flex h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors",
              currentPath === link.url
                ? "bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800",
            )}
          >
            {link.name}
          </a>
        {/each}
        <div class="my-1 h-px bg-neutral-200/50 dark:bg-neutral-800"></div>
        <a
          href="https://github.com/HeyHuazi/SVGLOGO"
          target="_blank"
          rel="noopener noreferrer"
          on:click={closeMenu}
          class="flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          <span>GitHub</span>
          {#if stars !== null}
            <span class="text-xs text-neutral-400 dark:text-neutral-500">· {stars} stars</span>
          {/if}
        </a>
        <button
          data-tally-open="3qOv78"
          data-tally-align-left="1"
          data-tally-hide-title="1"
          data-tally-overlay="1"
          on:click={closeMenu}
          class="flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-[#01B30B] hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          <span>提交图标</span>
        </button>
      </div>
    </div>
  {/if}

  <div class="absolute bottom-0 left-1/2 w-[calc(100%-56px)] max-w-[1280px] -translate-x-1/2">
    <div class="h-px bg-neutral-800/10 dark:bg-neutral-200/10"></div>
  </div>
</nav>
