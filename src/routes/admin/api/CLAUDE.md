module: routes/admin/api/
level: L2
parent: ../CLAUDE.md
members:
  ai/+server.ts: SvelteKit dev-only POST 只读接口，经 $env/dynamic/private 注入私有配置，接收草稿摘要并返回经校验的元数据建议（限流、15s 超时）
  batch/+server.ts: SvelteKit dev-only GET/PATCH/POST 接口，读写、单条移出、整批清空与发布本地版本批次，仅操作发布草稿与 changelog
  upload/+server.ts: SvelteKit dev-only multipart 接口，校验 primary/wordmark 槽位与元数据一致性（透传 update 品牌 id），组装聚合后触发批量入库事务

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
