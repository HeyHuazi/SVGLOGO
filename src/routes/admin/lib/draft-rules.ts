/*
 * [INPUT]: 依赖 types/assets 的资源变体纯函数、routes/admin/types 草稿/库存契约与 filename.ts 文件名诊断
 * [OUTPUT]: 对外提供 single/themed SVG 严格配对、标题/文件名规范化、普通品牌精确匹配、目标识别与批量即时预检
 * [POS]: routes/admin/lib 的客户端草稿规则层，与服务端 library.ts 共用完整主题成对和全资源唯一性语义
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { listStoredAssetFiles, listVariantValues, mapVariant, serializeStoredVariant, type AssetTheme, type AssetVariant, type StoredAssetFile } from "@/types/assets";
import type { Draft, ExistingAsset, SvgResource } from "../types";
import { getSvgFilenameError } from "./filename";

interface VariantSlots { single?: File; light?: File; dark?: File }
export interface PairedSvgFile { key: string; primary?: AssetVariant<File>; wordmark?: AssetVariant<File> }

function filenameParts(filename: string) {
  const stem = filename.replace(/\.svg$/i, "");
  const m = stem.match(/^(.*?)(?:_(wordmark))?(?:_(light|dark))?$/i);
  return { base: m?.[1] || stem, role: m?.[2] ? "wordmark" : "primary", theme: (m?.[3]?.toLocaleLowerCase() as AssetTheme | undefined) ?? "single" } as const;
}

export const baseName = (filename: string) => filenameParts(filename).base;
export const pairingKey = (filename: string) => baseName(filename).normalize("NFKC").toLocaleLowerCase();
export const cleanTitle = (filename: string) => baseName(filename).replace(/[-_]+/g, " ").trim();
export const safeFilename = (filename: string) => `${filename.replace(/\.svg$/i, "").replace(/[^\p{L}\p{N}_.-]/gu, "") || "Logo"}.svg`;
export const normalizedKey = (value: string) => value.trim().normalize("NFKC").toLocaleLowerCase();
export const findExistingAssetByPrimaryFilename = (assets: ExistingAsset[], filename: string) =>
  assets.find((a) => typeof a.file === "string" && normalizedKey(a.file) === normalizedKey(filename));
export const assetFilenames = (asset: ExistingAsset) => [
  ...listStoredAssetFiles(asset.file, `${asset.title} 主 Logo`),
  ...listStoredAssetFiles(asset.wordmark, `${asset.title} Wordmark`),
];

function sameStoredAsset(left: StoredAssetFile, right: StoredAssetFile) {
  const l = listStoredAssetFiles(left).map(normalizedKey).sort();
  const r = listStoredAssetFiles(right).map(normalizedKey).sort();
  return l.length === r.length && l.every((f, i) => f === r[i]);
}

export function isDraftTarget(asset: ExistingAsset, draft: Draft) {
  if (draft.operation !== "update" || !draft.target) return false;
  if (draft.target.id) return Boolean(asset.id) && normalizedKey(asset.id!) === normalizedKey(draft.target.id);
  return asset.category === draft.target.category && sameStoredAsset(asset.file, draft.target.primary);
}

function buildVariant(slots: VariantSlots, label: string): AssetVariant<File> | undefined {
  if (slots.single && (slots.light || slots.dark)) throw new Error(`${label}不能同时包含单一版本与 light/dark 版本`);
  if (slots.light || slots.dark) {
    if (!slots.light || !slots.dark) throw new Error(`${label}必须同时提供 light 与 dark 文件`);
    return { kind: "themed", light: slots.light, dark: slots.dark };
  }
  return slots.single ? { kind: "single", file: slots.single } : undefined;
}

export function pairSvgFiles(fileList: FileList | File[]): PairedSvgFile[] {
  const files = Array.from(fileList).filter((f) => f.type === "image/svg+xml" || /\.svg$/i.test(f.name));
  if (!files.length) throw new Error("请选择 SVG 文件");
  const pairs = new Map<string, { key: string; primary: VariantSlots; wordmark: VariantSlots }>();
  for (const file of files) {
    const { role, theme } = filenameParts(file.name);
    const key = pairingKey(file.name);
    const pair = pairs.get(key) ?? { key, primary: {}, wordmark: {} };
    if (pair[role][theme]) throw new Error(`同一批次无法自动区分重复文件：${file.name}`);
    pair[role][theme] = file;
    pairs.set(key, pair);
  }
  return [...pairs.values()].map((p) => {
    const primary = buildVariant(p.primary, `${p.key} 主 Logo`);
    const wordmark = buildVariant(p.wordmark, `${p.key} Wordmark`);
    return { key: p.key, ...(primary ? { primary } : {}), ...(wordmark ? { wordmark } : {}) };
  });
}

export const variantResources = (v: AssetVariant<SvgResource>) => listVariantValues(v);
export const variantFilenames = (v: AssetVariant<SvgResource>) => listVariantValues(v).map((r) => r.filename);
export const draftFilenames = (d: Draft) => [...variantFilenames(d.primary), ...(d.wordmark ? variantFilenames(d.wordmark) : [])];
export const storedDraftPrimary = (d: Draft): StoredAssetFile => serializeStoredVariant(mapVariant(d.primary, (r) => r.filename));

export function findConflictTarget(draft: Draft, existingAssets: ExistingAsset[]): ExistingAsset | null {
  if (draft.operation === "update") return null;
  const others = existingAssets.filter((a) => !isDraftTarget(a, draft));
  const tk = normalizedKey(draft.title);
  const byTitle = tk && others.find((a) => normalizedKey(a.title) === tk);
  if (byTitle) return byTitle;
  for (const f of draftFilenames(draft)) {
    const byFile = others.find((a) => assetFilenames(a).some((c) => normalizedKey(c) === normalizedKey(f)));
    if (byFile) return byFile;
  }
  return null;
}

export function validateDrafts(items: Draft[], existingAssets: ExistingAsset[]) {
  const fileCounts = new Map<string, number>();
  const titleCounts = new Map<string, number>();
  for (const item of items) {
    for (const f of draftFilenames(item)) fileCounts.set(normalizedKey(f), (fileCounts.get(normalizedKey(f)) ?? 0) + 1);
    titleCounts.set(normalizedKey(item.title), (titleCounts.get(normalizedKey(item.title)) ?? 0) + 1);
  }

  return items.map((item) => {
    const errors: string[] = [];
    const title = item.title.trim();
    const pFiles = variantFilenames(item.primary);
    const wFiles = item.wordmark ? variantFilenames(item.wordmark) : [];

    if (!title) errors.push("缺少展示名称");
    for (const f of pFiles) { const e = getSvgFilenameError(f); if (e) errors.push(`主 Logo：${e}`); }
    for (const f of wFiles) { const e = getSvgFilenameError(f); if (e) errors.push(`Wordmark：${e}`); }
    if (pFiles.some((p) => wFiles.some((w) => normalizedKey(p) === normalizedKey(w)))) errors.push("主 Logo 与 Wordmark 文件名相同");
    if (!item.category) errors.push("缺少分类");
    if (item.url.trim()) {
      try { if (!["http:", "https:"].includes(new URL(item.url).protocol)) errors.push("官网地址无效"); }
      catch { errors.push("官网地址无效"); }
    }
    for (const f of draftFilenames(item)) if ((fileCounts.get(normalizedKey(f)) ?? 0) > 1) errors.push(`批次内文件名重复：${f}`);
    if (title && (titleCounts.get(normalizedKey(title)) ?? 0) > 1) errors.push(`批次内展示名称重复：${title}`);

    const others = existingAssets.filter((a) => !isDraftTarget(a, item));
    const dupTitle = title && others.find((a) => normalizedKey(a.title) === normalizedKey(title));
    if (dupTitle) errors.push(`展示名称已存在：${dupTitle.title}（${dupTitle.category}）`);
    for (const [role, files] of [["主 Logo", pFiles], ["Wordmark", wFiles]] as const) {
      for (const f of files) {
        const dup = others.find((a) => assetFilenames(a).some((c) => normalizedKey(c) === normalizedKey(f)));
        if (dup) errors.push(`${role}文件名已被使用：${f} → ${dup.title}（${dup.category}）`);
      }
    }
    return [...new Set(errors)];
  });
}
