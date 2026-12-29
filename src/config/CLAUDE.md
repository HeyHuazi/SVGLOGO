module: config/
level: L2
parent: ../CLAUDE.md
members:
  categories.ts: TypeScript 分类真相源，维护目录名、数据分类名、展示名与投稿分类关键词
  pilot-brands.ts: TypeScript 30 个详情页试点清单与首页卡片详情链接解析，被详情路由、试点数据读取器、sitemap 与 svgCard 消费
  pilot-brands.test.ts: Vitest 试点配置防漂移测试，核对 primaryRoute 与 YAML brandId 一致及非试点链接返回空
  links.ts: TypeScript 站点链接真相源，统一维护主导航、页脚导航与友情链接配置
  sponsors.ts: TypeScript 赞助商配置，维护赞助卡片数据、方案定价与爱发电链接
  svg.ts: TypeScript SVG 质量常量，定义 200KB 体积上限与 46px 标准目标高度

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
