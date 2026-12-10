/*
 * [INPUT]: 无运行时依赖，集中维护跨组件复用的 Tailwind 类名配方
 * [OUTPUT]: 对外提供 buttonStyles、navLinkStyles 与 navCtaStyles 样式常量
 * [POS]: ui 的样式工厂，被导航栏与复制下载组件消费
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

export const buttonStyles =
  "flex items-center space-x-2 relative h-10 rounded-full border border-neutral-200 dark:border-neutral-800 bg-transparent px-4 text-neutral-950 dark:text-white hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 focus:outline-none focus:ring-1 focus:ring-neutral-300 dark:focus:ring-neutral-700 transition-colors duration-100 disabled:opacity-50 disabled:cursor-not-allowed";

export const navLinkStyles =
  "inline-flex items-center h-[30px] px-3 rounded-lg text-[13px] font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors duration-150";

export const navCtaStyles =
  "flex items-center justify-center w-24 shrink-0 gap-1.5 h-8 px-3 rounded-[10px] bg-[#01B30B] dark:bg-[#01B30B] text-white text-xs font-medium relative shadow-[#FFFFFF40_0px_0.5px_0px_inset,#0A0A0B08_0px_-1px_0px_inset,#007D0559_0px_2px_5px_-2px,#0A0A0B12_0px_0.5px_0px,#0A0A0B03_0px_9px_5px_-2px,#0A0A0B05_0px_5px_4px_-1px,#0A0A0B0A_0px_2px_3px_-1px] [text-shadow:#0A0A0B26_0px_0.5px_0px] hover:bg-[#02A50C] dark:hover:bg-[#02A50C] transition-colors duration-150";
