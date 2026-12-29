module: server/
level: L2
parent: ../CLAUDE.md
members:
  ai/provider.ts: TypeScript AI 配置加载器，从服务端环境变量读取 OpenAI 兼容配置，未配置时返回 null 降级
  ai/openai-compatible.ts: TypeScript OpenAI 兼容 HTTP 适配器，调用 chat/completions、剥离 JSON 围栏并归一超时与状态码
  ai/inference.ts: TypeScript 元数据建议推理层，生成提示词并对返回结果做分类白名单、URL 校验与未知 id 过滤
  library-index.ts: TypeScript 资产索引编译器，编译 static/library YAML 真相源（白名单导出 brandId/aliases/note，不导出 submitter）并原子输出首屏 src/data/svgs.ts、全量 static/data/svgs.json、categories.ts、static/sitemap.xml（含 30 个试点详情页 URL）与 _redirects
  pilot-brands.ts: TypeScript 试点详情页服务端数据读取器，按 brandId 精确匹配 YAML 并只返回白名单公开 DTO（不导出 submitter）
  pilot-brands.test.ts: Vitest 试点详情契约测试，覆盖 30 个文件存在、隐私字段白名单、非试点 404 与 sitemap 仅含试点详情页

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
