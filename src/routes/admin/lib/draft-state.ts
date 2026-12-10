/*
 * [INPUT]: 依赖浏览器 File/ObjectURL、types/assets 资源变体、routes/admin/types 与 draft-rules 严格配对/匹配规则
 * [OUTPUT]: 对外提供 single/themed 品牌草稿创建、既有品牌更新、资源替换/移除、清理与批量默认值应用
 * [POS]: routes/admin/lib 的客户端草稿状态层，守护品牌聚合根、显式更新目标和全部变体预览生命周期
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { listStoredAssetFiles, listVariantValues, mapVariant, parseStoredVariant, type AssetVariant } from "@/types/assets";
import type { Draft, ExistingAsset, SvgResource } from "../types";
import { baseName, cleanTitle, findExistingAssetByPrimaryFilename, normalizedKey, pairSvgFiles, pairingKey, safeFilename, variantFilenames } from "./draft-rules";

interface DraftDefaults { category: string; contributor: string }

export const resource = (file: File): SvgResource => ({ file, preview: URL.createObjectURL(file), filename: safeFilename(file.name) });
const resourceVariant = (files: AssetVariant<File>): AssetVariant<SvgResource> => mapVariant(files, resource);
const firstFile = (v: AssetVariant<File>) => (v.kind === "single" ? v.file : v.light);

function canonicalResourceVariant(files: AssetVariant<File>, names: ReturnType<typeof parseStoredVariant>): AssetVariant<SvgResource> {
  if (files.kind !== names.kind) throw new Error("更新资源形态与既有品牌不一致");
  return files.kind === "single" && names.kind === "single"
    ? { kind: "single", file: { ...resource(files.file), filename: names.file } }
    : { kind: "themed", light: { ...resource((files as Extract<AssetVariant<File>, { kind: "themed" }>).light), filename: (names as Extract<AssetVariant<string>, { kind: "themed" }>).light }, dark: { ...resource((files as Extract<AssetVariant<File>, { kind: "themed" }>).dark), filename: (names as Extract<AssetVariant<string>, { kind: "themed" }>).dark } };
}

export function createDraft(primaryFiles: AssetVariant<File>, defaults: DraftDefaults, wordmarkFiles?: AssetVariant<File>): Draft {
  return {
    id: crypto.randomUUID(),
    primary: resourceVariant(primaryFiles),
    ...(wordmarkFiles ? { wordmark: resourceVariant(wordmarkFiles) } : {}),
    operation: "add",
    title: cleanTitle(firstFile(primaryFiles).name),
    category: defaults.category,
    url: "",
    contributor: defaults.contributor,
  };
}

export function createUpdateDraft(primaryFiles: AssetVariant<File>, asset: ExistingAsset, wordmarkFiles?: AssetVariant<File>): Draft {
  return {
    id: crypto.randomUUID(),
    primary: canonicalResourceVariant(primaryFiles, parseStoredVariant(asset.file, `${asset.title} 主 Logo`)),
    ...(wordmarkFiles
      ? { wordmark: asset.wordmark ? canonicalResourceVariant(wordmarkFiles, parseStoredVariant(asset.wordmark, `${asset.title} Wordmark`)) : resourceVariant(wordmarkFiles) }
      : {}),
    target: { ...(asset.id ? { id: asset.id } : {}), category: asset.category, primary: asset.file },
    operation: "update",
    title: asset.title,
    category: asset.category,
    url: asset.url ?? "",
    contributor: asset.contributor ?? "",
  };
}

const releaseVariant = (v: AssetVariant<SvgResource> | undefined) => v && listVariantValues(v).forEach((i) => URL.revokeObjectURL(i.preview));
const namesOf = (v: AssetVariant<SvgResource>) => mapVariant(v, (r) => r.filename);

function replacePrimary(draft: Draft, files: AssetVariant<File>, wordmarkFiles?: AssetVariant<File>): Draft {
  const primaryNames = namesOf(draft.primary);
  const wmNames = draft.wordmark ? namesOf(draft.wordmark) : undefined;
  releaseVariant(draft.primary);
  if (wordmarkFiles) releaseVariant(draft.wordmark);
  const primary = canonicalResourceVariant(files, primaryNames);
  const wordmark = wordmarkFiles ? (wmNames ? canonicalResourceVariant(wordmarkFiles, wmNames) : resourceVariant(wordmarkFiles)) : draft.wordmark;
  return { ...draft, primary, ...(wordmark ? { wordmark } : {}) };
}

function sameTarget(draft: Draft, asset: ExistingAsset) {
  if (draft.operation !== "update" || !draft.target) return false;
  if (draft.target.id) return Boolean(asset.id) && normalizedKey(draft.target.id) === normalizedKey(asset.id!);
  const l = listStoredAssetFiles(draft.target.primary).map(normalizedKey);
  const r = listStoredAssetFiles(asset.file).map(normalizedKey);
  return draft.target.category === asset.category && l.length === r.length && l.every((f) => r.includes(f));
}

export function upsertUpdateDraft(drafts: Draft[], primaryFiles: AssetVariant<File>, asset: ExistingAsset, wordmarkFiles?: AssetVariant<File>) {
  const target = drafts.find((d) => sameTarget(d, asset));
  return target
    ? drafts.map((d) => (d.id === target.id ? replacePrimary(d, primaryFiles, wordmarkFiles) : d))
    : [...drafts, createUpdateDraft(primaryFiles, asset, wordmarkFiles)];
}

const samePairingKey = (draft: Draft, key: string) => variantFilenames(draft.primary).some((f) => pairingKey(f) === key);

export function addFilesToDrafts(drafts: Draft[], fileList: FileList | File[], defaults: DraftDefaults, existingAssets: ExistingAsset[] = []) {
  let next = [...drafts];
  for (const pair of pairSvgFiles(fileList)) {
    const match = next.find((d) => samePairingKey(d, pair.key) && !d.wordmark);
    if (pair.primary) {
      if (match && pair.wordmark) {
        next = next.map((d) =>
          d.id !== match.id ? d : match.operation === "update" ? replacePrimary(d, pair.primary!, pair.wordmark) : { ...d, wordmark: resourceVariant(pair.wordmark!) },
        );
      } else {
        const existing = pair.primary.kind === "single" ? findExistingAssetByPrimaryFilename(existingAssets, safeFilename(pair.primary.file.name)) : undefined;
        next = existing ? upsertUpdateDraft(next, pair.primary, existing, pair.wordmark) : [...next, createDraft(pair.primary, defaults, pair.wordmark)];
      }
    } else if (pair.wordmark) {
      next = match
        ? next.map((d) => (d.id === match.id ? { ...d, wordmark: resourceVariant(pair.wordmark!) } : d))
        : [...next, createDraft(pair.wordmark, defaults)];
    }
  }
  return next;
}

export const releaseDraftPreviews = (draft: Draft) => { releaseVariant(draft.primary); releaseVariant(draft.wordmark); };
export const replacePrimaryVariant = (drafts: Draft[], id: string, files: AssetVariant<File>) => drafts.map((d) => (d.id === id ? replacePrimary(d, files) : d));
export const replaceWordmark = (drafts: Draft[], id: string, files: AssetVariant<File>) => drafts.map((d) => (d.id === id ? (releaseVariant(d.wordmark), { ...d, wordmark: resourceVariant(files) }) : d));
export const removeWordmarkFromDraft = (drafts: Draft[], id: string) => drafts.map((d) => (d.id === id ? (releaseVariant(d.wordmark), { ...d, wordmark: undefined }) : d));
export const convertDraftToUpdate = (drafts: Draft[], id: string, asset: ExistingAsset) =>
  drafts.map((d) => (d.id === id ? { ...d, operation: "update" as const, category: asset.category, target: { ...(asset.id ? { id: asset.id } : {}), category: asset.category, primary: asset.file } } : d));

const refixFilenames = (v: AssetVariant<SvgResource>, base: string, role: "primary" | "wordmark") =>
  mapVariant(v, (item) => {
    const theme = item.filename.match(/_(light|dark)\.svg$/i)?.[1];
    return { ...item, filename: `${base}${role === "wordmark" ? "_wordmark" : ""}${theme ? `_${theme}` : ""}.svg` };
  });

export function swapPrimaryWordmark(drafts: Draft[], id: string) {
  return drafts.map((d) => {
    if (d.id !== id || !d.wordmark) return d;
    const base = baseName(d.wordmark.kind === "single" ? d.wordmark.file.filename : d.wordmark.light.filename);
    return { ...d, primary: refixFilenames(d.wordmark, base, "primary"), wordmark: refixFilenames(d.primary, base, "wordmark") };
  });
}

export function removeDraftFromList(drafts: Draft[], id: string) {
  const target = drafts.find((d) => d.id === id);
  if (target) releaseDraftPreviews(target);
  return drafts.filter((d) => d.id !== id);
}

export const clearDraftList = (drafts: Draft[]) => { drafts.forEach(releaseDraftPreviews); return [] as Draft[]; };
export const applyDefaultsToDrafts = (drafts: Draft[], defaults: DraftDefaults) =>
  drafts.map((d) => ({ ...d, category: defaults.category, ...(defaults.contributor.trim() ? { contributor: defaults.contributor.trim() } : {}) }));
