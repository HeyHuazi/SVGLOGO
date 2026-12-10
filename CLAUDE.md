# SVGLOGO - 中文 SVG Logo 索引与投稿处理系统

SvelteKit 2.5.7 + Svelte 4.2.15 + TypeScript 5.4.5 + Tailwind CSS 3.4.3 + Vite 5.2.10 + YAML 2.8.3

<directory>
.github/ - GitHub Actions 质量门禁与 Logo 投稿 Issue 模板，验证干净 checkout、生成一致性、Cloudflare 构建并承接公共贡献入口
src/ - 应用源码中枢，承载路由、组件、数据索引、服务端资产编译器、工具与维护后台边界 (9子目录: components, config, data, docs, routes, server, types, ui, utils)
scripts/ - SVG 库生成、扫描、尺寸门禁、viewBox 修复、品牌 id 迁移与统一 assets CLI（check/sync/summary），负责把 static/library 语义元数据折叠为 src/data 运行时索引
static/library/ - SVG 资产真相源，每个分类目录用 _meta.yaml 描述 logo 条目并由脚本生成前端数据
static/ - 静态公共资源，包含字体、图片、站点清单、robots 与 sitemap
</directory>

<config>
AGENTS.md - 仓库级 Agent 协作宪法，定义人格、心法、平静镣铐宪法、GEB 宣言与汇报规范
package.json - pnpm 10、Node 20 契约、质量脚本、SvelteKit 依赖与 SVG 流水线入口
svelte.config.js - SvelteKit、Cloudflare adapter、紧凑静态路由排除规则与 mdsvex 编译配置
wrangler.toml - Cloudflare Pages 构建输出目录与 nodejs_compat 运行时配置
vite.config.ts - Vite、别名、测试与构建配置入口
tailwind.config.js - Tailwind 主题、暗色模式与内容扫描配置
postcss.config.js - Tailwind/PostCSS 管线配置
prettier.config.cjs - Prettier 与 Tailwind 类名排序格式化配置
svgo.config.js - SVG 优化规则，服务 optimize:svg
_headers - 静态部署响应头策略
tsconfig.json - TypeScript/Svelte 检查入口，继承 .svelte-kit/tsconfig.json 并承载严格类型规则
.env.example - 可选 51LA 统计与 AI 元数据建议（OpenAI 兼容）环境变量契约
</config>

<architecture>
数据流: static/library/*/_meta.yaml → src/types/assets.ts 规范化 single/themed 资源 → src/server/library-index.ts → src/data/svgs.ts + src/data/categories.ts → src/routes/+page.svelte 渲染。
投稿流: 本地 single 或完整 light/dark SVG 草稿 → dev-only src/routes/admin 严格配对与全批预检（稳定品牌 id 目标、同形态 rename 事务清理旧文件）→ 原子写入全部 SVG/YAML/release draft → 单次生成前端索引 → 品牌级批次写 changelog。
发布边界: 管理面板维护资产事实、派生索引、结构化更新日志与草稿状态，不执行 Git、tag、push、构建或外部发布。
运行边界: /admin 仅在 dev 模式和 localhost 可用，生产环境始终返回不可用且不执行本地资产写入。
</architecture>

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
