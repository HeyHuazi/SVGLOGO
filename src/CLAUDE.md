module: src/
level: L2
parent: ../CLAUDE.md
members:
  app.css: Tailwind 全局样式入口，定义滚动条变量、焦点轮廓、动效降级与 GeistMono 字体声明
  app.d.ts: SvelteKit 全局类型声明入口，承载 App 命名空间扩展
  app.html: SvelteKit HTML 壳文件，挂载 manifest/apple-touch-icon、同步首帧主题、延后统计脚本并按需加载 Tally 表单
  components/: Svelte 视图组件层，封装导航、Hero、赞助区、搜索、侧栏、Logo 卡片、复制、页级下载弹窗、轻提示与页脚
  config/: 静态配置真相源，集中维护分类、站点导航与友链、赞助商与 SVG 质量阈值
  data/: 编译产物与版本日志层，暴露首屏 SVG 切片、全量懒加载器、分类索引、changelog 与 dev-only 发布草稿
  routes/: SvelteKit 路由层，承载预渲染首页与关于页、全局错误页与 dev-only 后台
  server/: 服务端领域层，编译 static/library YAML 真相源并输出首屏切片、静态全量 JSON、sitemap.xml 与 _redirects，提供 AI 元数据建议
  types/: 共享类型与资产本体层，定义 single/themed 资源模型、分类联合类型与 SVG 条目契约
  ui/: 底层 UI 组件层，提供原生 dialog、轻量图标、样式工厂与共享动效
  utils/: 浏览器通用工具层，提供剪贴板、类名拼接、主题状态、轻提示、SVG 缓存拉取、导出管线与按需拼音匹配
  index.test.ts: Vitest 冒烟测试，验证生成 JSON 全量索引与首屏切片契约，并守住 PUBLIC_ 前缀变量进入客户端的 envPrefix 前提

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
