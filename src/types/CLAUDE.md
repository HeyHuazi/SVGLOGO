module: types/
level: L2
parent: ../CLAUDE.md
members:
  assets.ts: TypeScript 品牌资源本体模型，定义 single/themed 判别联合及解析、序列化、映射、枚举与主题选择纯函数，拒绝半套主题
  assets.test.ts: Vitest 资源本体单测，覆盖字符串/对象解析、完整主题规范化、映射枚举与半套主题拒绝
  categories.ts: TypeScript 分类联合类型定义，由 src/config/categories 单一配置推导
  svg.ts: TypeScript SVG 条目契约，基于共享存储资源模型描述主 Logo、wordmark、多分类结构及可选公开检索字段 brandId/aliases/note

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
