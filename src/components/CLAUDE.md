module: components/
level: L2
parent: ../CLAUDE.md
members:
  copySvg.svelte: Svelte 零依赖 SVG/PNG 复制下拉菜单，解析当前主题主 Logo 或 Wordmark 并写入剪贴板
  download-assets.ts: TypeScript 下载视图模型，将主 Logo/Wordmark 与 single/light/dark 矩阵展开为统一下载项与主题预览
  download-assets.test.ts: Vitest 下载视图模型单测，覆盖单一/主题主 Logo 与 Wordmark 的条目、文件名与预览选择
  downloadSvg.svelte: Svelte 全页单实例下载弹窗，基于 ui/modal 与 svgExport 导出 SVG、PNG 与动态 JSZip 主题包
  emptyState.svelte: Svelte 空状态组件，复用静态 /images/empty.svg 渲染搜索无匹配提示
  footer.svelte: Svelte 页脚组件，复用静态 logo.svg 与 config/links 展示版权、导航与友链
  githubStarButton.svelte: Svelte GitHub 星标按钮组件，悬停切换星标动效并展示实时 stars 数
  heroSection.svelte: Svelte 首页 Hero 组件，消费 20 条精简切片并按空闲回调加载装饰轮播图
  homeSearch.svelte: Svelte 底部悬浮搜索框，提供快捷键与示例词，外框承载随搜索栏淡出的雪沿
  homeSidebar.svelte: Svelte 首页分类侧栏，雪沿随选中指示器移动，侧栏派发分类切换事件
  navbar.svelte: Svelte 顶部导航组件，复用静态 logo.svg，承接导航及移动菜单开合、GitHub 星标、投稿入口、主题切换及 dev-only `/admin`
  sponsorSection.svelte: Svelte 赞助商区块，按配置渲染真实卡和占位卡，各卡顶边独立积雪
  svgCard.svelte: Svelte Logo 卡片组件，按交互预解码标识或组合预览，向首页下载弹窗派发 download 事件，试点品牌显示标题与详情页入口
  toaster.svelte: Svelte 全局右下角轻提示栈视图，订阅 utils/toast，协调堆栈进退场

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
