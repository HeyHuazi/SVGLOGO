<!--
  [INPUT]: 依赖 svelte/easing、@/ui/icon 与 @/ui/styles 统一按钮配方，复用共享动效时序。
  [OUTPUT]: 对外提供 GithubStarButton 悬停星标切换按钮组件
  [POS]: components 层的 GitHub 星标按钮视图，被 navbar 桌面端消费
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { enter, surface } from "@/ui/motion";
  import Icon from "@/ui/icon.svelte";
  import { buttonClass } from "@/ui/styles";

  export let stars: number | null = null;
  export let className = "";

  let hovered = false;
</script>

<a
  href="https://github.com/HeyHuazi/SVGLOGO"
  target="_blank"
  rel="noopener noreferrer"
  aria-label="GitHub Stars"
  on:mouseenter={() => (hovered = true)}
  on:mouseleave={() => (hovered = false)}
  on:focus={() => (hovered = true)}
  on:blur={() => (hovered = false)}
  class={buttonClass(
    "surface",
    "sm",
    `transition-[color,background-color,transform] hover:scale-[1.02] active:scale-[0.96] ${className}`,
  )}
>
  <span class="relative flex h-[16px] w-[16px] shrink-0 items-center justify-center">
    {#if hovered}
      <span class="absolute inset-0 flex items-center justify-center" use:surface={{ kind: "tooltip", direction: "down" }} transition:enter|local={{ kind: "tooltip", direction: "down" }}>
        <Icon name="star" size={16} class="text-yellow-400" strokeWidth={2.2} />
        <span class="absolute -right-2 -top-3 text-yellow-200" transition:enter|local={{ kind: "tooltip", direction: "up" }}>
          <svg class="h-2.5 w-2.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l2.4 7.6H22l-6.2 4.5 2.4 7.6-6.2-4.5-6.2 4.5 2.4-7.6L2 9.6h7.6z" />
          </svg>
        </span>
      </span>
    {:else}
      <span class="absolute inset-0 flex items-center justify-center text-black dark:text-neutral-400" use:surface={{ kind: "tooltip", direction: "up" }} transition:enter|local={{ kind: "tooltip", direction: "up" }}>
        <svg width="16" height="16" viewBox="0 0 256 250" fill="currentColor">
          <path d="M128.001 0C57.317 0 0 57.307 0 128.001c0 56.554 36.676 104.535 87.535 121.46 6.397 1.185 8.746-2.777 8.746-6.158 0-3.052-.12-13.135-.174-23.83-35.61 7.742-43.124-15.103-43.124-15.103-5.823-14.795-14.213-18.73-14.213-18.73-11.613-7.944.876-7.78.876-7.78 12.853.902 19.621 13.19 19.621 13.19 11.417 19.568 29.945 13.911 37.249 10.64 1.149-8.272 4.466-13.92 8.127-17.116-28.431-3.236-58.318-14.212-58.318-63.258 0-13.975 5-25.394 13.188-34.358-1.329-3.224-5.71-16.242 1.24-33.874 0 0 10.749-3.44 35.21 13.121 10.21-2.836 21.16-4.258 32.038-4.307 10.878.049 21.837 1.47 32.066 4.307 24.431-16.56 35.165-13.12 35.165-13.12 6.967 17.63 2.584 30.65 1.255 33.873 8.207 8.964 13.173 20.383 13.173 34.358 0 49.163-29.944 59.988-58.447 63.157 4.591 3.972 8.682 11.762 8.682 23.704 0 17.126-.148 30.91-.148 35.126 0 3.407 2.304 7.398 8.792 6.14C219.37 232.5 256 184.537 256 128.002 256 57.307 198.691 0 128.001 0Z" />
        </svg>
      </span>
    {/if}
  </span>

  {#if stars !== null}
    <span use:surface={{ kind: "list" }} transition:enter|local={{ kind: "list" }} class="text-xs font-medium text-black dark:text-neutral-300">{stars}</span>
  {/if}
</a>
