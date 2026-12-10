/*
 * [INPUT]: 依赖浏览器 fetch/FormData、types/assets 变体枚举与 routes/admin/types 草稿/release 契约
 * [OUTPUT]: 对外提供上传变体品牌草稿、保存 release 草稿、执行 release 动作、发布更新日志与请求 AI 建议的 HTTP 适配函数
 * [POS]: routes/admin/lib 的客户端 API 边界，集中维护 multipart 资源槽位协议与 AI 建议降级
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import type { AssetVariant } from "@/types/assets";
import type { Draft, ReleaseState, SvgResource } from "../types";

export interface UploadResult { ok: true; count: number; fileCount: number; items: ReleaseState["active"]["items"] }
export interface AiSuggestion { title?: string; category?: string; url?: string; confidence?: number }

async function jsonResult<T>(res: Response, fallback: string): Promise<T> {
  const result = await res.json();
  if (!res.ok || result.ok === false) throw new Error(result.error || fallback);
  return result as T;
}

const jsonFetch = <T>(url: string, method: string, body: unknown, fallback: string) =>
  fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => jsonResult<T>(r, fallback));

const resourceMeta = (v: AssetVariant<SvgResource>) =>
  v.kind === "single"
    ? { kind: "single" as const, filename: v.file.filename }
    : { kind: "themed" as const, lightFilename: v.light.filename, darkFilename: v.dark.filename };

function appendFiles(form: FormData, id: string, role: "primary" | "wordmark", v: AssetVariant<SvgResource>) {
  if (v.kind === "single") form.set(`${role}:single:${id}`, v.file.file, v.file.file.name);
  else {
    form.set(`${role}:light:${id}`, v.light.file, v.light.file.name);
    form.set(`${role}:dark:${id}`, v.dark.file, v.dark.file.name);
  }
}

export async function uploadDrafts(drafts: Draft[]): Promise<UploadResult> {
  const form = new FormData();
  form.set(
    "drafts",
    JSON.stringify(
      drafts.map(({ id, operation, target, title, primary, wordmark, category, url, contributor }) => ({
        id, operation, ...(target ? { target } : {}), title, primary: resourceMeta(primary),
        ...(wordmark ? { wordmark: resourceMeta(wordmark) } : {}), category, url, contributor,
      })),
    ),
  );
  drafts.forEach((d) => {
    appendFiles(form, d.id, "primary", d.primary);
    if (d.wordmark) appendFiles(form, d.id, "wordmark", d.wordmark);
  });
  return jsonResult<UploadResult>(await fetch("/admin/api/upload", { method: "POST", body: form }), "批量入库失败");
}

export const saveReleaseDraft = (active: ReleaseState["active"]) => jsonFetch<ReleaseState>("/admin/api/batch", "PATCH", active, "保存批次失败");
export const runReleaseAction = (action: "remove-item" | "clear", id?: string) =>
  jsonFetch<{ ok: true; state: ReleaseState }>("/admin/api/batch", "POST", { action, ...(id ? { id } : {}) }, "更新记录操作失败").then((r) => r.state);
export const publishReleaseBatch = () =>
  jsonFetch<{ ok: true; state: ReleaseState }>("/admin/api/batch", "POST", { action: "publish" }, "发布失败").then((r) => r.state);
export const requestAiSuggestions = (drafts: Array<{ id: string; filename: string; title: string; category: string }>) =>
  jsonFetch<{ ok: true; suggestions: Record<string, AiSuggestion> }>("/admin/api/ai", "POST", { drafts }, "AI 建议请求失败").then((r) => r.suggestions ?? {});
