/*
 * [INPUT]: 依赖 svelte/store 的 writable 与浏览器 localStorage / matchMedia
 * [OUTPUT]: 对外提供 mode 只读主题状态与 toggleMode 切换函数，零依赖替代 mode-watcher
 * [POS]: utils 的主题状态中心，同步 html.dark 类名、localStorage 与 meta[name=theme-color]
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import { writable } from "svelte/store";

export type ThemeMode = "light" | "dark";
const STORAGE_KEY = "mode-watcher-mode";

function detectInitial(): ThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function applyTheme(next: ThemeMode) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", next === "dark");
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", next === "dark" ? "#171717" : "#FAFAFA");
}

const store = writable<ThemeMode>(detectInitial());

export const mode = { subscribe: store.subscribe };

export function syncThemeOnMount() {
  const current = detectInitial();
  store.set(current);
  applyTheme(current);
}

export function toggleMode() {
  store.update((prev) => {
    const next: ThemeMode = prev === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
    applyTheme(next);
    return next;
  });
}
