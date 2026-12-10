/*
 * [INPUT]: 依赖 openai-compatible 的 JSON 出站能力与结构化草稿摘要（文件名/标题/分类，不含 SVG 内容）
 * [OUTPUT]: 对外提供 BrandSuggestion 契约、buildSuggestionPrompt 与 parseSuggestions 严格校验解析
 * [POS]: server/ai 的建议推理层；AI 只产出建议，所有字段经人工确认与确定性校验后才生效
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import type { AiConfig } from "./provider";
import { chatCompletionJson } from "./openai-compatible";

export interface SuggestionRequestItem {
  id: string;
  filename: string;
  title: string;
  category: string;
}

export interface BrandSuggestion {
  title?: string;
  category?: string;
  url?: string;
  confidence: number;
}

export interface CategoryOption {
  folder: string;
  name: string;
}

const TITLE_MAX = 80;
const URL_MAX = 300;
const PROMPT_ITEM_LIMIT = 20;

export function buildSuggestionPrompt(
  items: SuggestionRequestItem[],
  categories: CategoryOption[],
): { system: string; user: string } {
  const folderLine = categories
    .map((category) => `${category.folder}（${category.name}）`)
    .join("、");
  const drafts = items
    .map(
      (item) =>
        `- id: ${item.id}；文件名: ${item.filename}；当前标题: ${item.title || "（空）"}；当前分类: ${item.category}`,
    )
    .join("\n");
  return {
    system: [
      "你是 SVG Logo 资产库的元数据助手。",
      "只根据文件名与已有字段推断，不猜测不存在的信息。",
      '只输出 JSON：{"suggestions":[{"id":"...","title":"...","category":"...","url":"...","confidence":0到1}]}。',
      "title 是品牌的规范展示名称（中文品牌用中文名，英文品牌用官方拼写）。",
      `category 必须从这些 folder 中选择：${folderLine}。`,
      "url 是品牌官网，仅在非常确定时给出，否则省略。",
      "没有把握的字段直接省略，不要编造。",
    ].join("\n"),
    user: `请为以下 ${items.length} 个品牌草稿给出元数据建议：\n${drafts}`,
  };
}

function cleanTitle(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const value = raw.trim();
  if (!value || value.length > TITLE_MAX) return undefined;
  return value;
}

function cleanUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const value = raw.trim();
  if (!value || value.length > URL_MAX) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

// 严格解析：字段类型错误即丢弃该字段，id 未知或建议为空即丢弃整条
export function parseSuggestions(
  raw: unknown,
  knownIds: string[],
  folders: string[],
): Map<string, BrandSuggestion> {
  const results = new Map<string, BrandSuggestion>();
  const list = (raw as { suggestions?: unknown })?.suggestions;
  if (!Array.isArray(list)) return results;
  const ids = new Set(knownIds);
  const folderSet = new Set(folders);

  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const id = (entry as { id?: unknown }).id;
    if (typeof id !== "string" || !ids.has(id)) continue;
    const title = cleanTitle((entry as { title?: unknown }).title);
    const categoryRaw = (entry as { category?: unknown }).category;
    const category =
      typeof categoryRaw === "string" && folderSet.has(categoryRaw.trim())
        ? categoryRaw.trim()
        : undefined;
    const url = cleanUrl((entry as { url?: unknown }).url);
    const confidenceRaw = (entry as { confidence?: unknown }).confidence;
    const confidence =
      typeof confidenceRaw === "number" && Number.isFinite(confidenceRaw)
        ? Math.min(Math.max(confidenceRaw, 0), 1)
        : 0.5;
    if (!title && !category && !url) continue;
    results.set(id, {
      ...(title ? { title } : {}),
      ...(category ? { category } : {}),
      ...(url ? { url } : {}),
      confidence,
    });
  }
  return results;
}

export async function inferBrandSuggestions(
  config: AiConfig,
  items: SuggestionRequestItem[],
  categories: CategoryOption[],
): Promise<Map<string, BrandSuggestion>> {
  const bounded = items.slice(0, PROMPT_ITEM_LIMIT);
  const raw = await chatCompletionJson(
    config,
    buildSuggestionPrompt(bounded, categories),
  );
  return parseSuggestions(
    raw,
    bounded.map((item) => item.id),
    categories.map((category) => category.folder),
  );
}
