/*
 * [INPUT]: 依赖 SvelteKit RequestHandler、$env/dynamic/private 运行时环境、admin/lib/guard dev-only 保护、admin 分类配置与 server/ai 建议推理
 * [OUTPUT]: 对外提供 POST /admin/api/ai，接收草稿摘要并返回经严格校验的元数据建议
 * [POS]: routes/admin/api 的 AI 建议适配器；限流、限量、超时，未配置或失败时返回可降级错误，绝不写资产；env 适配层在此注入（dev 下无前缀私有变量仅存于 $env 管道，不在 process.env）
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { json } from "@sveltejs/kit";
import { env } from "$env/dynamic/private";
import type { RequestHandler } from "./$types";
import { assertAdminRequest } from "../../lib/guard";
import { adminCategories } from "../../lib/catalog";
import { loadAiConfig } from "@/server/ai/provider";
import { inferBrandSuggestions } from "@/server/ai/inference";

const MAX_ITEMS = 20;
const MAX_BODY_BYTES = 4096;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 20;

let hits: number[] = [];

function allowRequest(): boolean {
  const now = Date.now();
  hits = hits.filter((time) => now - time < RATE_WINDOW_MS);
  if (hits.length >= RATE_LIMIT) return false;
  hits.push(now);
  return true;
}

interface SuggestionPayload {
  drafts?: unknown;
}

function parseItems(payload: SuggestionPayload) {
  if (!Array.isArray(payload.drafts) || !payload.drafts.length)
    throw new Error("缺少待分析的品牌草稿");
  if (payload.drafts.length > MAX_ITEMS)
    throw new Error(`单次最多分析 ${MAX_ITEMS} 个品牌`);
  return payload.drafts.map((raw) => {
    if (!raw || typeof raw !== "object")
      throw new Error("草稿摘要格式无效");
    const item = raw as Record<string, unknown>;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    const filename =
      typeof item.filename === "string" ? item.filename.trim().slice(0, 120) : "";
    const title =
      typeof item.title === "string" ? item.title.trim().slice(0, 120) : "";
    const category =
      typeof item.category === "string"
        ? item.category.trim().slice(0, 60)
        : "";
    if (!id || !filename) throw new Error("草稿摘要缺少 id 或文件名");
    return { id, filename, title, category };
  });
}

export const POST: RequestHandler = async ({ request }) => {
  assertAdminRequest(request, true);

  const config = loadAiConfig(env);
  if (!config)
    return json(
      { ok: false, error: "AI 未配置：请在 .env.local 设置 AI_API_KEY" },
      { status: 503 },
    );
  if (!allowRequest())
    return json(
      { ok: false, error: "请求过于频繁，请稍后再试" },
      { status: 429 },
    );

  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES)
      return json({ ok: false, error: "请求体过大" }, { status: 413 });
    const items = parseItems(JSON.parse(text) as SuggestionPayload);
    const suggestions = await inferBrandSuggestions(
      config,
      items,
      adminCategories,
    );
    return json({ ok: true, suggestions: Object.fromEntries(suggestions) });
  } catch (cause) {
    const message =
      cause instanceof Error && /AI/.test(cause.message)
        ? cause.message
        : "AI 建议暂不可用，已保留本地规则结果";
    return json({ ok: false, error: message }, { status: 400 });
  }
};
