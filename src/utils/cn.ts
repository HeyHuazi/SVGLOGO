/*
 * [INPUT]: 无运行时依赖
 * [OUTPUT]: 对外提供轻量类名合并函数 cn，替代 clsx + tailwind-merge
 * [POS]: utils 的基础类名拼接工具，被组件与 ui 共享
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
export type ClassInput = string | false | null | undefined;

export function cn(...inputs: ClassInput[]): string {
  return inputs.filter(Boolean).join(" ");
}
