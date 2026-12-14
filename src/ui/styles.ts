/*
 * [INPUT]: 依赖 @/utils/cn 拼接 Tailwind 类名，承载全站前台按钮的统一设计令牌与变体配方
 * [OUTPUT]: 对外提供 buttonClass（primary / surface / ghost / icon 变体与 sm / md / icon-sm / icon-md 尺寸）、segmentActiveClass 与 navLinkStyles
 * [POS]: ui 的唯一按钮样式真相源，被导航栏、分类侧栏、卡片、复制菜单、下载弹窗、空状态、首页与错误页共同消费
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { cn } from "@/utils/cn";

export type ButtonVariant = "primary" | "surface" | "ghost" | "icon";
export type ButtonSize = "sm" | "md" | "icon-sm" | "icon-md";

const BUTTON_BASE =
  "inline-flex items-center justify-center rounded-[10px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  // 品牌主操作（提交图标、提交反馈、返回首页）：立体光泽品牌绿
  primary:
    "bg-[#01B30B] text-white shadow-[#FFFFFF40_0px_0.5px_0px_inset,#0A0A0B08_0px_-1px_0px_inset,#007D0559_0px_2px_5px_-2px,#0A0A0B12_0px_0.5px_0px,#0A0A0B03_0px_9px_5px_-2px,#0A0A0B05_0px_5px_4px_-1px,#0A0A0B0A_0px_2px_3px_-1px,#007D05_0px_0px_0px_0.5px] [text-shadow:#0A0A0B26_0px_0.5px_0px] hover:bg-[#02A50C]",
  // 次级白底浮雕操作（GitHub Star、主题切换、菜单、下载、复制、加载更多、回顶）
  surface:
    "bg-white text-neutral-800 shadow-[#0A0A0B08_0px_-1px_0px_inset,#0A0A0B12_0px_0.5px_0px,#0A0A0B03_0px_9px_5px_-2px,#0A0A0B05_0px_5px_4px_-1px,#0A0A0B0A_0px_2px_3px_-1px,#0A0A0B1A_0px_0px_0px_0.5px] hover:bg-neutral-50 dark:bg-neutral-800 dark:text-neutral-200 dark:shadow-[#FFFFFF14_0px_0.5px_0px_inset,#00000040_0px_1px_2px_0px,#FFFFFF1A_0px_0px_0px_0.5px] dark:hover:bg-neutral-700",
  // 轻量幽灵操作（排序切换、移动端菜单项、次级文字操作）
  ghost:
    "bg-transparent text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100",
  // 图标操作（卡片底部工具栏、弹窗关闭按钮）
  icon:
    "bg-transparent text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-700/50 dark:hover:text-neutral-100",
};

const BUTTON_SIZES: Record<"sm" | "md", string> = {
  sm: "h-8 gap-1.5 px-3 text-xs",
  md: "h-10 gap-2 px-4 text-sm",
};

const ICON_BUTTON_SIZES: Record<"sm" | "md", string> = {
  sm: "h-8 w-8 p-0",
  md: "h-9 w-9 p-0",
};

export function buttonClass(
  variant: ButtonVariant = "surface",
  size: ButtonSize = "sm",
  extra?: string,
): string {
  // cn 只做拼接不解决类名冲突，图标尺寸必须整块选用，禁止用 px-0/w-8 覆盖含 px-3 的文字尺寸
  const iconSized = variant === "icon" || size.startsWith("icon-");
  const iconKey: "sm" | "md" = size === "icon-md" || size === "md" ? "md" : "sm";
  const sizeClass = iconSized ? ICON_BUTTON_SIZES[iconKey] : BUTTON_SIZES[size as "sm" | "md"];
  return cn(BUTTON_BASE, BUTTON_VARIANTS[variant], sizeClass, extra);
}

// 分段/侧栏选中指示器（复用 surface 浮雕底座，告别突兀黑块）
export const segmentActiveClass =
  "rounded-[10px] bg-white shadow-[#0A0A0B08_0px_-1px_0px_inset,#0A0A0B12_0px_0.5px_0px,#0A0A0B03_0px_9px_5px_-2px,#0A0A0B05_0px_5px_4px_-1px,#0A0A0B0A_0px_2px_3px_-1px,#0A0A0B1A_0px_0px_0px_0.5px] dark:bg-neutral-800 dark:shadow-[#FFFFFF14_0px_0.5px_0px_inset,#00000040_0px_1px_2px_0px,#FFFFFF1A_0px_0px_0px_0.5px]";

// 顶部导航链接样式
export const navLinkStyles =
  "inline-flex items-center h-8 px-3 rounded-[10px] text-[13px] font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/60 hover:text-neutral-950 dark:hover:bg-neutral-800 dark:hover:text-white transition-colors duration-150";
