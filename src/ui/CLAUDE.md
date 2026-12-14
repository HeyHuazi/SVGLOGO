module: ui/
level: L2
parent: ../CLAUDE.md
members:
  icon.svelte: Svelte 轻量化 24×24 SVG 图标原语，集中提供前台 12 枚线性图标
  MotionTuner.svelte: 开发环境调参面板，读写共享 token，回放已挂载界面并展示曲线。
  motion-tuner.d.ts: 开发调参虚拟入口类型，连接根布局与 Vite 构建。
  motion.ts: 共享动效 token、弹簧采样、Svelte 过渡、布局位移与回放登记。
  modal.svelte: Svelte 原生 HTMLDialogElement 弹窗组件，协调 Esc、遮罩关闭、退出过渡和焦点恢复
  styles.ts: TypeScript 全站按钮样式真相源，提供 buttonClass（primary/surface/ghost/icon 变体，sm/md/icon-sm/icon-md 尺寸）、segmentActiveClass 与 navLinkStyles

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
