module: routes/admin/
level: L2
parent: ../CLAUDE.md
members:
  +page.server.ts: SvelteKit dev-only 服务端加载器，读取本地分类、品牌资产清单与发布批次，无远程请求
  +page.svelte: Svelte 资产工作台编排页，装配 Navbar 并持有跨面板状态；协调草稿预检、发布草稿保存与批量入库，规则与传输委托给 lib
  admin.css: CSS 后台局部样式表，定义 /admin 面板、表单、按钮、状态徽章、预览列表与暗色变量
  types.ts: TypeScript 后台共享契约，复用 assets 变体模型声明品牌草稿、更新目标、分类与发布状态
  api/: 后台 API 路由层，承接 AI 元数据建议、品牌资产 multipart 上传与版本批次读写发布
  components/: 后台视图组件层，拆分品牌草稿卡片、发布决策面板与本地资产检索面板
  lib/: 后台领域与规则层，集中安全边界、分类适配、文件名/SVG 校验、草稿状态、品牌聚合事务与版本日志

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
