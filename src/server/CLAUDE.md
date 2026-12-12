module: server/
level: L2
parent: ../CLAUDE.md
members:
  ai/provider.ts: TypeScript AI 配置加载器，从服务端环境变量读取 OpenAI 兼容配置，未配置时返回 null 降级
  ai/openai-compatible.ts: TypeScript OpenAI 兼容 HTTP 适配器，调用 chat/completions、剥离 JSON 围栏并归一超时与状态码
  ai/inference.ts: TypeScript 元数据建议推理层，生成提示词并对返回结果做分类白名单、URL 校验与未知 id 过滤
  library-index.ts: TypeScript 资产索引编译器，编译 static/library YAML 真相源并原子输出首屏 src/data/svgs.ts、全量 static/data/svgs.json、categories.ts、static/sitemap.xml 与 _redirects

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
