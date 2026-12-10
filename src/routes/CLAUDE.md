module: routes/
level: L2
parent: ../CLAUDE.md
members:
  +error.svelte: Svelte 全局错误页组件，支持 404 倒计时回首页与插画拖拽彩蛋
  +layout.svelte: Svelte 根布局组件，挂载全局样式、主题同步与 Toaster
  +page.ts: SvelteKit 首页预渲染声明（prerender = true）
  +page.svelte: Svelte 预渲染首页，首屏零请求出图，空闲预取全量 JSON，O(1) 分页切片并托管全页唯一 DownloadSvg 弹窗
  about/: 预渲染关于页路由目录，内联站点介绍与更新日志时间线
  admin/: dev-only 本地资产工作台，维护 static/library 真相源、生成索引与本地发布批次
  api/: 公共 API 路由目录，暴露站点访问量查询接口
  directory/: 分类路径重定向路由，将 /directory/[slug] 301 跳转至首页 ?category= 查询

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
