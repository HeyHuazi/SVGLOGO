/**
 * [INPUT]: 无运行时依赖
 * [OUTPUT]: 声明首页为构建期静态预渲染，零 Worker 冷启动直出边缘缓存 HTML
 * [POS]: routes 的首页预渲染边界
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
export const prerender = true;
