module: routes/admin/lib/
level: L2
parent: ../CLAUDE.md
members:
  admin-api.ts: TypeScript 浏览器 HTTP 客户端，封装品牌 multipart 上传、发布草稿保存/移出/清空/发布与 AI 建议请求
  catalog.ts: TypeScript 后台分类适配器，基于 src/config/categories 提供下拉选项与分类校验
  draft-rules.ts: TypeScript 客户端草稿规则层，实现 single/themed 配对、标题与文件名清洗、稳定 id 优先的更新识别、冲突目标探测与批量预检
  draft-rules.test.ts: Vitest 草稿规则单测，覆盖主题配对、半套主题拒绝、NFKC 匹配、wordmark 回退、批内/全库冲突与 URL 校验
  draft-state.ts: TypeScript 客户端草稿状态层，负责 File 转草稿、更新目标继承、冲突转更新、槽位互换重派生、Object URL 生命周期与批量默认值
  draft-state.test.ts: Vitest 草稿状态单测，覆盖自动更新、主题新增/更新、文件名继承、重复目标释放、隐式形态变更拒绝与槽位互换
  filename.ts: TypeScript 共享文件名规则，推导 SVG basename、输出错误诊断并拦截路径穿越，供前端预检与服务端事务复用
  filename.test.ts: Vitest 文件名边界单测，覆盖品牌映射、错误文案与非法路径拦截
  guard.ts: TypeScript 后台安全守卫，提供 assertAdminRequest 校验 dev 环境、loopback 主机、同源写请求与可选 ADMIN_TOKEN
  library.ts: TypeScript 本地品牌资产领域服务，以稳定品牌 id 与主标/Wordmark 为聚合根执行批量 add/update、保留 note 与 aliases 更新、仅删除全库无引用的旧文件（staleTargets 引用保护）、原子写盘与单次索引生成
  library.test.ts: Vitest 临时目录集成测试，覆盖多分类聚合入库、形态门禁、冲突拦截、危险 SVG 零写入、生成失败回滚、品牌 id 唯一化、note 保留与共享旧文件引用保护
  brand-id-migration.test.ts: Vitest 品牌 id 迁移单测，覆盖同名条目独立分配、输入不变、幂等与全局重复自检
  release.ts: TypeScript 本地版本批次服务，持久化发布 journal、登记品牌条目、支持草稿移出/清空并幂等写入 changelog.json
  release.test.ts: Vitest 发布状态单测，覆盖缺失草稿回退、遗留字段剥离、journal 持久化、移出/清空与发布中修改保护
  svg-layout.ts: TypeScript 只读 SVG 布局诊断器，解析 viewBox、分级计算四边留白与背景/复杂度扫描，并在浏览器侧以 getBBox/getCTM 合并内容边界
  svg-layout.test.ts: Vitest 布局诊断单测，覆盖 viewBox 解析、留白分级、padding 计算、白底与复杂结构检测
  svg.ts: TypeScript SVG 入库校验器，剥离合法 DOCTYPE、拒绝危险节点/脚本并统一视图高度
  svg.test.ts: Vitest SVG 安全单测，覆盖尺寸规范化与危险内容拦截

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
