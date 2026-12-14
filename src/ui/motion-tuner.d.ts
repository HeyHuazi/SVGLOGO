/*
 * [INPUT]: 依赖 Vite 提供的虚拟调参入口。
 * [OUTPUT]: 声明调参组件或空入口的类型。
 * [POS]: 连接根布局与开发专用调参组件。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
declare module "virtual:motion-tuner" {
  import type { ComponentType } from "svelte";
  const tuner: ComponentType | null;
  export default tuner;
}
