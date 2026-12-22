module: ui/
level: L2
parent: ../CLAUDE.md
members:
  icon.svelte: Svelte 轻量化 24×24 SVG 图标原语，集中提供前台 12 枚线性图标
  MotionTuner.svelte: 开发环境调参面板，读写共享 token，回放已挂载界面并展示曲线。
  motion-tuner.d.ts: 开发调参虚拟入口类型，连接根布局与 Vite 构建。
  motion.ts: 共享动效 token、弹簧采样、Svelte 过渡、布局位移与回放登记。
  modal.svelte: Svelte 原生 HTMLDialogElement 弹窗组件，协调 Esc、遮罩关闭、退出过渡和焦点恢复
  snow.ts: 雪景物理与几何真相源，导出常量及雪堆重采样、沉降、指针挖雪、飞溅粒子与飘雪推进纯函数
  snow.test.ts: 雪景纯函数契约测试，验证雪晶半径、列宽重采样、沉降上限、挖雪出粒、粒子回收与落地重置
  snowLayer.svelte: 全屏飘雪与底部积雪 Canvas 2D 层，30fps 节流、指针扫雪、暗色适配与减少动效降级
  snowman.svelte: 右下角像素雪人 SVG，桌面视口随指针倾斜、转动目光与鼻子，离开页面复原
  styles.ts: TypeScript 全站按钮样式真相源，提供 buttonClass（primary/surface/ghost/icon 变体，sm/md/icon-sm/icon-md 尺寸）、segmentActiveClass 与 navLinkStyles

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
