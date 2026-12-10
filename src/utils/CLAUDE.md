module: utils/
level: L2
parent: ../CLAUDE.md
members:
  clipboard.ts: TypeScript 剪贴板工具，封装浏览器文本复制能力
  cn.ts: TypeScript 零依赖类名拼接函数，过滤假值后以空格合并
  getSvgContent.ts: TypeScript SVG 拉取工具，校验响应与 SVG 内容，缓存成功结果并驱逐失败项
  getSvgContent.test.ts: Vitest SVG 拉取单测，覆盖缓存复用与失败重试
  pinyin.ts: TypeScript 紧凑拼音匹配工具，按需动态加载并缓存标题全拼与首字母
  svgExport.ts: TypeScript 统一导出管线，提供 SVG→PNG 画布转换、原生 Blob 下载与按需 JSZip 打包
  theme.ts: TypeScript 零依赖深浅色主题状态中心，同步 html.dark、localStorage 与 theme-color
  toast.ts: TypeScript 零依赖全局轻提示状态通道，提供 success/error/message API

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
