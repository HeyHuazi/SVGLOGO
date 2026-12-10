/**
 * [INPUT]: 依赖 ./svgs 生成的首屏切片与全量懒加载入口
 * [OUTPUT]: 对外统一转发 initialSvgs、heroSvgs、totalSvgCount、exampleTitles 与 loadAllSvgs
 * [POS]: data 的稳定公共入口
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
export {
  initialSvgs,
  heroSvgs,
  totalSvgCount,
  lastUpdated,
  exampleTitles,
  loadAllSvgs,
} from "./svgs";
