module: ui/
level: L2
parent: ../CLAUDE.md
members:
  icon.svelte: Svelte 轻量化 24×24 SVG 图标原语，集中提供前台 12 枚线性图标
  MotionTuner.svelte: 开发环境调参面板，读写共享 token，回放已挂载界面并展示曲线。
  motion-tuner.d.ts: 开发调参虚拟入口类型，连接根布局与 Vite 构建。
  motion.ts: 共享动效 token、弹簧采样、Svelte 过渡、布局位移与回放登记。
  modal.svelte: Svelte 原生 HTMLDialogElement 弹窗组件，协调 Esc、遮罩关闭、退出过渡和焦点恢复
  snow.ts: 雪景物理，提供雪沿碰撞、雪堆采样、沉降、挖雪与粒子推进
  snow.test.ts: 雪景物理测试，覆盖采样、沉降上限、粒子回收、底部与雪沿的落点和扫雪
  snowCap.svelte: 局部 SVG 雪沿，随宿主移动，向 snowLayer 暴露可受滚动容器裁剪的落雪几何
  snowLayer.svelte: Canvas 2D 全屏飘雪与飞溅粒子，统一推进底部和局部雪沿的沉降与扫雪
  snowman.svelte: 右下角像素雪人 SVG，桌面视口随指针倾斜、转动目光与鼻子，离开页面复原
  styles.ts: TypeScript 全站按钮样式真相源，提供 buttonClass（primary/surface/ghost/icon 变体，sm/md/icon-sm/icon-md 尺寸）、segmentActiveClass 与 navLinkStyles

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
