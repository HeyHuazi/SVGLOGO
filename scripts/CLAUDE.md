module: scripts/
level: L2
parent: ../CLAUDE.md
members:
  assets.ts: TypeScript 统一资产 CLI（pnpm assets），串联只读门禁（check）、索引再生（sync）、全库健康扫描（summary）与字标画布规范化（wordmark）
  check-generated.ts: TypeScript 索引漂移门禁，调用 src/server/library-index 内存编译并比对 src/data 索引、全量 JSON、sitemap.xml 与 _redirects
  check-size.ts: TypeScript SVG 体积门禁，递归校验 static/library 的共享上限与逐文件批准限额，由 prebuild 调用
  check-static.ts: TypeScript 静态资产孤儿门禁，校验根级 manifest.json 与 static/images、static/fonts、static/data 中的零引用文件并拦截提交
  check-urls.ts: TypeScript 官网链接校验 CLI，仅将 HTTP 404/410 判为死链，超时与反爬降级为警告
  fix-viewbox.ts: TypeScript viewBox 补齐工具，依据 width/height 为缺失 viewBox 的 SVG 补充视口属性
  generate-svgs.ts: TypeScript 索引生成 CLI，调用 src/server/library-index 原子输出 src/data/svgs.ts 与 categories.ts
  migrate-brand-ids.ts: TypeScript 品牌 id 补写 CLI 与纯函数 applyBrandIdMigrations，按条目实例分配全局唯一 id 并写后自检（默认 dry-run，--write 落盘）
  normalize-wordmarks.ts: Blink 以 2048 像素宽测量 alpha ≥ 8 的包围盒，为 assets wordmark 预览或改写根画布，并列出目录中跳过的 SVG
  scan-svgs.ts: TypeScript 资产扫描器，基于 readdir 做大小写敏感存在性校验并单列旧链接保留的退役文件（LEGACY_RETAINED_FILES，check:library），--write 供 repair:library-meta 写回
  title-mappings.json: JSON 品牌标题映射表，为生成器与文件名推导提供标准显示名

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
