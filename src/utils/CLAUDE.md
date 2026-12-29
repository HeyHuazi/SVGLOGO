module: utils/
level: L2
parent: ../CLAUDE.md
members:
  clipboard.ts: TypeScript 剪贴板工具，封装浏览器文本复制能力
  cn.ts: TypeScript 零依赖类名拼接函数，过滤假值后以空格合并
  getSvgContent.ts: TypeScript SVG 拉取工具，校验响应与 SVG 内容，缓存成功结果并驱逐失败项
  getSvgContent.test.ts: Vitest SVG 拉取单测，覆盖缓存复用与失败重试
  pinyin.ts: TypeScript 紧凑拼音工具，提供 getPinyinForms（补全缺字与多音词组、全拼不混入缺字汉字）与兼容 pinyinMatch
  search.ts: TypeScript 统一搜索核心纯函数，按品牌 ID/正式名/核准别名精确优先、词边界拉丁、多词与拼音前缀分层相关度并返回核对提示与公开备注
  search.test.ts: Vitest 搜索冻结验收与回归门禁，覆盖冻结 90 查询 ≥86 门禁、10 条边界全过、留出集非退化与拼音完整性
  search-frozen-fixture.json: JSON 审计冻结搜索样本（90 条明确查询与 30 条独立留出集；留出集只验非退化不调参）
  svgExport.ts: TypeScript 统一导出管线，提供 SVG→PNG 画布转换、原生 Blob 下载与按需 JSZip 打包
  theme.ts: TypeScript 零依赖深浅色主题状态中心，同步 html.dark、localStorage 与 theme-color
  toast.ts: TypeScript 零依赖全局轻提示状态通道，提供 success/error/message API

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
