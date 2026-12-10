<!--
  [INPUT]: 无外部依赖，接收图标名、尺寸、线宽与类名
  [OUTPUT]: 对外提供极轻量化 Icon 矢量图标组件，替代前台 lucide-svelte 运行时包装
  [POS]: ui 的前台图标原语，被首页、卡片、复制/下载弹窗与 GitHub 星标按钮消费
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  type IconName =
    | "star"
    | "sort-desc"
    | "sort-asc"
    | "arrow-up"
    | "download"
    | "link"
    | "baseline"
    | "sparkles"
    | "copy"
    | "clipboard"
    | "loader"
    | "x";

  export let name: IconName;
  export let size = 16;
  export let strokeWidth = 2;
  let className = "";
  export { className as class };

  const PATHS: Record<IconName, string> = {
    star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
    "sort-desc": "m21 16-4 4-4-4M17 20V4M3 8l4-4 4 4M7 4v16",
    "sort-asc": "m3 16 4 4 4-4M7 20V4M21 8l-4-4-4 4M17 4v16",
    "arrow-up": "m5 12 7-7 7 7M12 19V5",
    download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
    link: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
    baseline: "M4 20h16M6 16l6-12 6 12M8 12h8",
    sparkles: "m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3zM5 3v4M19 17v4M3 5h4M17 19h4",
    copy: "M8 4v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7.242a2 2 0 0 0-.602-1.43L16.083 2.57A2 2 0 0 0 14.685 2H10a2 2 0 0 0-2 2zM16 18v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2",
    clipboard: "M8 2h8v4H8zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",
    loader: "M12 2v4M16.2 7.8l2.9-2.9M18 12h4M16.2 16.2l2.9 2.9M12 18v4M4.9 19.1l2.9-2.9M2 12h4M4.9 4.9l2.9 2.9",
    x: "M18 6 6 18M6 6l12 12",
  };
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  class={className}
>
  <path d={PATHS[name]} />
</svg>
