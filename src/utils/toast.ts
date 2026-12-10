/*
 * [INPUT]: 依赖 svelte/store 的 writable
 * [OUTPUT]: 对外提供 toasts 状态订阅与 toast.success/error/message 提示 API，零依赖替代 svelte-sonner
 * [POS]: utils 的全局轻提示通道，被前台复制下载组件与 Admin 工作台共同消费
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import { writable } from "svelte/store";

export type ToastKind = "success" | "error" | "message";

export interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  description?: string;
}

let nextId = 1;
const store = writable<ToastItem[]>([]);
export const toasts = { subscribe: store.subscribe };

export function dismissToast(id: number) {
  store.update((items) => items.filter((item) => item.id !== id));
}

function push(kind: ToastKind, title: string, opts?: { description?: string }) {
  const id = nextId++;
  store.update((items) => [...items.slice(-3), { id, kind, title, description: opts?.description }]);
  if (typeof setTimeout !== "undefined") setTimeout(() => dismissToast(id), 3200);
}

export const toast = {
  success: (title: string, opts?: { description?: string }) => push("success", title, opts),
  error: (title: string, opts?: { description?: string }) => push("error", title, opts),
  message: (title: string, opts?: { description?: string }) => push("message", title, opts),
};
