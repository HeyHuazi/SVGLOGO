module: routes/
level: L2
parent: ../CLAUDE.md
members:
  +error.svelte: Svelte 全局错误页组件，支持 404 倒计时回首页与插画拖拽彩蛋
  +layout.svelte: Svelte 根布局组件，挂载主题、统计、Toaster、全屏雪景层与像素雪人、路由过渡与开发调参面板
  +page.ts: SvelteKit 首页预渲染声明（prerender = true）
  +page.svelte: Svelte 预渲染首页，首屏零请求出图，空闲预取全量 JSON，接入 searchCatalog 统一相关度搜索（别名/品牌 ID/相近核对提示/备注提示与索引失败重试），O(1) 分页切片并托管全页唯一 DownloadSvg 弹窗
  about/: 预渲染关于页路由目录，内联站点介绍、灰格错峰淡入淡出与更新日志时间线
  logo/: 试点品牌独立详情页路由目录（30 个 brandId 静态预渲染，非试点 404）
  admin/: dev-only 本地资产工作台，维护 static/library 真相源、生成索引与本地发布批次

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
