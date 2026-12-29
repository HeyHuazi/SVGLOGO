/*
 * [INPUT]: 依赖 node:fs 读取 static/library 各分类 _meta.yaml、YAML、types/assets 资源模型、config/categories 与 config/pilot-brands 试点清单
 * [OUTPUT]: 对外提供 PilotBrandDetail（仅含公开白名单字段的 DTO）、PilotBrandSummary、listPilotBrandDetails 与 getPilotBrandDetail
 * [POS]: server 的试点详情页数据读取层，被 routes/logo/[brandId] 预渲染 load 消费；只按 brandId 精确匹配 YAML 条目且不导出 submitter 等内部字段
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import * as YAML from "yaml";
import {
  mapVariant,
  parseStoredVariant,
  serializeStoredVariant,
  type StoredAssetFile,
} from "../types/assets";
import { getCategoryByFolder } from "../config/categories";
import { PILOT_BRANDS } from "../config/pilot-brands";

interface MetaItem {
  id?: string;
  title: string;
  file: StoredAssetFile;
  wordmark?: StoredAssetFile;
  url?: string;
  note?: string;
  addedAt?: string;
  submitter?: string;
}

interface MetaFile {
  items?: MetaItem[];
}

export interface PilotBrandDetail {
  brandId: string;
  title: string;
  titleEn: string;
  category: string;
  primary: StoredAssetFile;
  wordmark?: StoredAssetFile;
  url?: string;
  note?: string;
  addedAt?: string;
  previewNote?: string;
}

export interface PilotBrandSummary {
  brandId: string;
  title: string;
}

export interface PilotBrandLoadOptions {
  libraryDir?: string;
}

function validHttpUrl(value: string | undefined): string | undefined {
  if (!value || value === "TODO") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? value : undefined;
  } catch {
    return undefined;
  }
}

async function collectPilotDetails(libraryDir: string): Promise<PilotBrandDetail[]> {
  const byId = new Map<string, Array<{ folder: string; item: MetaItem }>>();
  const dirs = await readdir(libraryDir, { withFileTypes: true });
  for (const entry of dirs) {
    if (!entry.isDirectory()) continue;
    const metaPath = join(libraryDir, entry.name, "_meta.yaml");
    if (!existsSync(metaPath)) continue;
    const meta = YAML.parse(await readFile(metaPath, "utf8")) as MetaFile | null;
    for (const item of meta?.items ?? []) {
      if (!item?.id) continue;
      const list = byId.get(item.id) ?? [];
      list.push({ folder: entry.name, item });
      byId.set(item.id, list);
    }
  }

  return PILOT_BRANDS.map((pilot) => {
    const matches = byId.get(pilot.brandId) ?? [];
    if (matches.length !== 1) {
      throw new Error("试点品牌 " + pilot.brandId + " 在库中应恰好命中 1 条，实际 " + matches.length + " 条");
    }
    const { folder, item } = matches[0];
    const category = getCategoryByFolder(folder)?.dataName ?? folder;
    const toRoute = (stored: StoredAssetFile, label: string) =>
      serializeStoredVariant(mapVariant(parseStoredVariant(stored, label), (name) => "/library/" + folder + "/" + name));
    const detail: PilotBrandDetail = {
      brandId: pilot.brandId,
      title: item.title,
      titleEn: pilot.titleEn,
      category,
      primary: toRoute(item.file, item.title + " 主 Logo"),
      ...(item.wordmark
        ? { wordmark: toRoute(item.wordmark, item.title + " 组合标") }
        : {}),
      ...(validHttpUrl(item.url) ? { url: validHttpUrl(item.url) } : {}),
      ...(typeof item.note === "string" && item.note.trim() ? { note: item.note.trim() } : {}),
      ...(item.addedAt ? { addedAt: item.addedAt } : {}),
      ...(pilot.previewNote ? { previewNote: pilot.previewNote } : {}),
    };
    return detail;
  });
}

export async function listPilotBrandDetails(
  options: PilotBrandLoadOptions = {},
): Promise<PilotBrandDetail[]> {
  const libraryDir = options.libraryDir ?? resolve(process.cwd(), "static/library");
  return collectPilotDetails(libraryDir);
}

export async function getPilotBrandDetail(
  brandId: string,
  options: PilotBrandLoadOptions = {},
): Promise<PilotBrandDetail | null> {
  if (!PILOT_BRANDS.some((item) => item.brandId === brandId)) return null;
  const libraryDir = options.libraryDir ?? resolve(process.cwd(), "static/library");
  const all = await collectPilotDetails(libraryDir);
  return all.find((item) => item.brandId === brandId) ?? null;
}

export async function listPilotBrandSummaries(
  options: PilotBrandLoadOptions = {},
): Promise<PilotBrandSummary[]> {
  const all = await listPilotBrandDetails(options);
  return all.map((item) => ({ brandId: item.brandId, title: item.title }));
}
