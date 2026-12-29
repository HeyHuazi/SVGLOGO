/*
 * [INPUT]: 依赖 types/svg 的 iSVG 与 utils/pinyin 的 getPinyinForms（纯函数，零 DOM/Node 依赖）
 * [OUTPUT]: 对外提供 SearchOutcome、normalizeSearchKey、searchCatalog 纯函数搜索（分层相关度、别名、品牌 ID、词边界与多词匹配）
 * [POS]: utils 的前台统一搜索核心，被首页 +page.svelte 与搜索测试/基准脚本共同调用；与排序展示组件解耦，结果确定可复现
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import type { iSVG } from "@/types/svg";
import { getPinyinForms } from "./pinyin";

export interface SearchOutcome {
  results: iSVG[];
  /** Top1 是否为正式名称、品牌 ID 或核准别名的精确命中（而非子品牌/相近词） */
  exactMatch: boolean;
  /** 非精确命中但返回相近结果时的核对提示 */
  notice?: string;
  /** 前排结果附带的公开备注（如仅黑版、官网重建来源） */
  notes: string[];
}

interface PreparedItem {
  item: iSVG;
  titleLower: string;
  titleCompact: string;
  brandLower: string;
  aliasLowers: string[];
  aliasCompacts: string[];
  latinWords: string[];
  pyFull: string;
  pyInitials: string;
}

interface Candidate {
  score: number;
  exact: boolean;
}

const PUNCT_RE = /[\s·•・.．、,，.。:：;；\-_/\\()[\]（）【】'"’]+/g;

export function normalizeSearchText(value: string): string {
  return value.normalize("NFKC").trim().toLowerCase();
}

export function normalizeSearchKey(value: string): string {
  return normalizeSearchText(value).replace(PUNCT_RE, "");
}

function latinTokens(value: string): string[] {
  const withCamelSpaces = value
    .normalize("NFKC")
    .replace(/([a-z])([A-Z])/g, "$1 $2");
  return withCamelSpaces
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

const indexCache = new WeakMap<readonly iSVG[], PreparedItem[]>();

function prepareIndex(items: readonly iSVG[]): PreparedItem[] {
  const hit = indexCache.get(items);
  if (hit) return hit;
  const prepared = items.map((item) => {
    const aliases = Array.isArray(item.aliases)
      ? item.aliases.filter((a): a is string => typeof a === "string" && Boolean(a.trim()))
      : [];
    const brand = typeof item.brandId === "string" ? item.brandId : "";
    const { full, initials } = getPinyinForms(item.title);
    return {
      item,
      titleLower: normalizeSearchText(item.title),
      titleCompact: normalizeSearchKey(item.title),
      brandLower: normalizeSearchText(brand),
      aliasLowers: aliases.map((a) => normalizeSearchText(a)),
      aliasCompacts: aliases.map((a) => normalizeSearchKey(a)).filter(Boolean),
      latinWords: [...latinTokens(item.title), ...latinTokens(brand), ...aliases.flatMap(latinTokens)],
      pyFull: full,
      pyInitials: initials,
    };
  });
  indexCache.set(items, prepared);
  return prepared;
}

function better(a: Candidate | null, b: Candidate | null): Candidate | null {
  if (!b) return a;
  if (!a || b.score > a.score) return b;
  return a;
}

function scoreItem(p: PreparedItem, rawQuery: string): Candidate | null {
  const q = normalizeSearchText(rawQuery);
  const qc = normalizeSearchKey(q);
  if (!q || !qc) return null;

  let best: Candidate | null = null;

  // Tier 1: 正式名称、brandId、规范化全名精确命中
  if (p.titleLower === q) best = better(best, { score: 1010, exact: true });
  if (p.brandLower && p.brandLower === q) best = better(best, { score: 1005, exact: true });
  if (p.titleCompact === qc) best = better(best, { score: 1000, exact: true });

  // Tier 2: 核准别名精确命中
  if (p.aliasLowers.some((a) => a === q)) best = better(best, { score: 920, exact: true });
  if (p.aliasCompacts.some((a) => a === qc)) best = better(best, { score: 900, exact: true });

  // Tier 3: 前缀命中（标题或别名前缀；短标题优先）
  const compactLen = Math.max(1, p.titleCompact.length);
  const shorterBonus = Math.max(0, Math.round(40 * (qc.length / compactLen)));
  if (p.titleCompact.startsWith(qc) && qc.length >= 1) {
    best = better(best, { score: 720 + shorterBonus, exact: false });
  }
  if (p.aliasCompacts.some((a) => a.startsWith(qc) && a.length > qc.length)) {
    best = better(best, { score: 700 + shorterBonus, exact: false });
  }

  const hasHan = /[\u4e00-\u9fff]/.test(q);
  const tokens = q.split(/[\s_\-/·.,，。]+/).filter(Boolean);

  // 多关键词空格查询：每个词都至少在一个可检索字段命中（含别名与拼音）
  if (tokens.length > 1) {
    const allHit = tokens.every((tok) => {
      const tc = normalizeSearchKey(tok);
      if (!tc) return true;
      return (
        p.titleCompact.includes(tc) ||
        p.aliasCompacts.some((a) => a.includes(tc)) ||
        (p.brandLower && p.brandLower.includes(normalizeSearchText(tok))) ||
        (!hasHan && (p.pyFull.includes(tc) || p.pyInitials.startsWith(tc)))
      );
    });
    if (allHit) best = better(best, { score: 600, exact: false });
    return best;
  }

  // 单词查询的补充匹配层（严格弱于精确与前缀）
  if (hasHan) {
    if (qc.length >= 2) {
      if (p.titleCompact.includes(qc)) {
        best = better(best, { score: 460 + shorterBonus, exact: false });
      } else if (p.aliasCompacts.some((a) => a.includes(qc))) {
        best = better(best, { score: 420, exact: false });
      }
    } else if (p.titleCompact.includes(qc)) {
      best = better(best, { score: 300, exact: false });
    }
    return best;
  }

  // 纯拉丁/数字查询：只用词首匹配或拼音前缀，不做裸 includes 子串（避免 thu 命中 github、ai 命中拼音中段）
  if (/^[a-z0-9 ._-]+$/.test(q)) {
    const qa = q.replace(/[^a-z0-9]/g, "");
    if (qa) {
      if (p.latinWords.some((w) => w.startsWith(qa))) {
        best = better(best, { score: 520, exact: false });
      }
      if (qa.length >= 2 && p.pyInitials.startsWith(qa)) {
        best = better(best, { score: 470, exact: false });
      }
      if (qa.length >= 2 && p.pyFull.startsWith(qa)) {
        best = better(best, { score: 430, exact: false });
      }
    }
  }
  return best;
}

export function searchCatalog(items: readonly iSVG[], rawQuery: string): SearchOutcome {
  const q = rawQuery.trim();
  if (!q) {
    return { results: [...items], exactMatch: true, notes: [] };
  }
  const prepared = prepareIndex(items);
  const scored: Array<{ item: iSVG; score: number; exact: boolean; pos: number }> = [];

  prepared.forEach((p, pos) => {
    const c = scoreItem(p, q);
    if (c && c.score > 0) scored.push({ item: p.item, score: c.score, exact: c.exact, pos });
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // 同分优先更短标题（更接近目标本体），再用 brandId/标题稳定破平局，不依赖数组位置
    const lc = a.item.title.length - b.item.title.length;
    if (lc !== 0) return lc;
    const ba = a.item.brandId || "", bb = b.item.brandId || "";
    if (ba !== bb) return ba < bb ? -1 : 1;
    return a.item.title < b.item.title ? -1 : a.item.title > b.item.title ? 1 : a.pos - b.pos;
  });

  const results = scored.map((s) => s.item);
  const topExact = scored[0]?.exact ?? false;
  const notes: string[] = [];
  for (const item of results.slice(0, 3)) {
    const n = typeof item.note === "string" ? item.note.trim() : "";
    if (n && !notes.includes(n)) notes.push(n);
  }

  let notice: string | undefined;
  if (!topExact && results.length > 0) {
    notice =
      "未找到与「" +
      q +
      "」完全匹配的品牌或核准别名，以下为相近或关联结果（可能含子品牌），请核对品牌主体后使用。";
  }

  return { results, exactMatch: topExact, ...(notice ? { notice } : {}), notes };
}
