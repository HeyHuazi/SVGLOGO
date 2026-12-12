<!--
  [INPUT]: 依赖静态插画 /images/empty.svg、@/ui/styles 统一按钮配方与 Tally 点击按需弹窗属性
  [OUTPUT]: 对外提供 EmptyState 空状态组件，剥离 29KB 内联 SVG 出首屏 JS 包
  [POS]: components 层的首页搜索无结果视图
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { buttonClass } from "@/ui/styles";

  export let searchTerm = "";
</script>

<div class="flex flex-col items-center justify-center gap-3 py-20 text-center">
  <img
    src="/images/empty.svg"
    alt="未找到结果"
    width="120"
    height="62"
    loading="lazy"
    class="h-auto w-[120px] flex-shrink-0 dark:invert dark:hue-rotate-180"
  />
  <div class="flex flex-col items-center gap-0.5">
    <p class="mb-1 text-[20px] font-medium leading-7 text-black dark:text-white">
      找不到{searchTerm ? `"${searchTerm}"` : ""}
    </p>
    <p class="text-sm leading-none text-[#4B5563] dark:text-neutral-400">
      尝试使用其他关键词或切换分类
    </p>
  </div>
  <button
    type="button"
    data-tally-open="3qOv78"
    data-tally-align-left="1"
    data-tally-hide-title="1"
    data-tally-overlay="1"
    class={buttonClass("primary", "sm")}
  >
    <span>提交反馈</span>
  </button>
</div>
