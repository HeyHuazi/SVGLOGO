module: data/
level: L2
parent: ../CLAUDE.md
members:
  categories.ts: TypeScript 自动生成分类索引，由 src/server/library-index 从 _meta.yaml 统计编译
  changelog.json: JSON 结构化版本日志数据源，存储 releases 与 legacy 记录
  changelog.ts: TypeScript 版本日志门面，声明版本类型并将 releases 与 legacy 合并按日期倒序导出
  index.ts: TypeScript 数据入口，转发首屏 initialSvgs、heroSvgs、totalSvgCount、lastUpdated、exampleTitles 与 loadAllSvgs
  release-draft.json: JSON dev-only 本地发布草稿与 journal 状态文件
  svgs.ts: TypeScript 自动生成精简首屏切片与全量 CDN JSON 懒加载器，完整 913 条数据位于 static/data/svgs.json

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
