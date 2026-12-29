module: routes/logo/
level: L2
parent: ../CLAUDE.md
members:
  [brandId]/+page.ts: SvelteKit 详情页预渲染声明（prerender = true）与 30 个试点 brandId 的 entries 参数生成
  [brandId]/+page.server.ts: SvelteKit 详情页服务端 load，读取白名单 detail 与 30 个试点摘要，非试点 brandId 抛 404
  [brandId]/+page.svelte: Svelte 品牌详情页视图，提供主标/组合标切换、深浅背景预览、SVG/PNG 下载、复制 SVG/直链、官网/来源/note 与试点互链

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
