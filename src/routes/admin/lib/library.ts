/*
 * [INPUT]: 依赖 static/library、YAML、types/assets 变体模型、共享索引编译器、分类/文件名/SVG 门禁与 release 草稿
 * [OUTPUT]: 对外提供稳定品牌 ID 生成、完整品牌查询与变体批量入库；原子维护全部 SVG、元数据、索引和品牌级发布条目（更新保留 note，仅清理全库无其他条目引用的旧文件）
 * [POS]: routes/admin/lib 的品牌资产聚合根与唯一写事务边界；品牌身份由稳定 id 承担，文件名仅表示资源，拒绝半套主题与跨分类更新
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { existsSync } from "node:fs";
import { readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import * as YAML from "yaml";
import {
  listStoredAssetFiles,
  listVariantValues,
  mapVariant,
  parseStoredVariant,
  serializeStoredVariant,
  type AssetVariant,
  type StoredAssetFile,
} from "@/types/assets";
import { resolveLibraryIndexPaths, writeLibraryIndex, type LibraryIndexOptions } from "@/server/library-index";
import { isCategoryFolder } from "./catalog";
import { validateSvgFilename } from "./filename";
import { validateAndNormalizeSvg } from "./svg";
import { appendReleaseItem, DEFAULT_RELEASE_DRAFT, readReleaseState, type ReleaseChange } from "./release";

const DEFAULT_LIBRARY_DIR = resolve(process.cwd(), "static/library");

type MetaItem = { id?: string; title: string; file: StoredAssetFile; wordmark?: StoredAssetFile; url?: string; note?: string; aliases?: string[]; submitter?: string; addedAt?: string };
type MetaFile = { order?: number; items: MetaItem[] };

export interface ExistingAsset { id?: string; title: string; file: StoredAssetFile; wordmark?: StoredAssetFile; category: string; url?: string; contributor?: string }
export interface SvgResourceInput { svg: string; filename: string }
type ResourceVariantInput = SvgResourceInput | AssetVariant<SvgResourceInput>;
export interface IngestAssetInput {
  operation: Exclude<ReleaseChange, "remove">;
  target?: { id?: string; category: string; primary: StoredAssetFile };
  primary: ResourceVariantInput;
  wordmark?: ResourceVariantInput;
  category: string;
  title: string;
  url?: string;
  contributor?: string;
}
interface IngestOptions extends LibraryIndexOptions { releasePath?: string; generateIndex?: (options: LibraryIndexOptions) => Promise<unknown> }
interface PreparedResource { filename: string; svg: string; target: string }
interface PreparedAsset { input: IngestAssetInput; primary: AssetVariant<PreparedResource>; wordmark?: AssetVariant<PreparedResource>; url?: string; metaPath: string; brandId?: string }
interface Snapshot { path: string; content: string | undefined }

let writeQueue = Promise.resolve();
const serialize = <T>(op: () => Promise<T>): Promise<T> => {
  const next = writeQueue.then(op, op);
  writeQueue = next.then(() => undefined, () => undefined);
  return next;
};

const norm = (v: string) => v.trim().normalize("NFKC").toLocaleLowerCase();
const sameFile = (a: string, b: string) => norm(a) === norm(b);
const sameStored = (a: StoredAssetFile, b: StoredAssetFile) => {
  const l = listStoredAssetFiles(a).map(norm).sort();
  const r = listStoredAssetFiles(b).map(norm).sort();
  return l.length === r.length && l.every((f, i) => f === r[i]);
};
const inputVariant = (v: ResourceVariantInput): AssetVariant<SvgResourceInput> => ("kind" in v ? v : { kind: "single", file: v });
const vRes = (v: AssetVariant<PreparedResource> | undefined) => (v ? listVariantValues(v) : []);
const allRes = (a: PreparedAsset) => [...vRes(a.primary), ...vRes(a.wordmark)];
const dispFile = (v: AssetVariant<PreparedResource>) => (v.kind === "single" ? v.file.filename : v.light.filename);
const storedVar = (v: AssetVariant<PreparedResource>): StoredAssetFile => serializeStoredVariant(mapVariant(v, (r) => r.filename));
const optRead = (p: string) => (existsSync(p) ? readFile(p, "utf8") : Promise.resolve(undefined));
const restore = (s: Snapshot) => (s.content === undefined ? rm(s.path, { force: true }) : writeFile(s.path, s.content, "utf8"));

function parseMeta(raw: string, path: string): MetaFile {
  const parsed = YAML.parse(raw);
  if (!parsed || !Array.isArray(parsed.items)) throw new Error(`元数据格式无效: ${path}`);
  parsed.items.forEach((item: MetaItem, i: number) => {
    if (!item?.title || !item.file) throw new Error(`${path} 第 ${i + 1} 项缺少 title 或 file`);
    parseStoredVariant(item.file, `${path} 第 ${i + 1} 项主 Logo`);
    if (item.wordmark) parseStoredVariant(item.wordmark, `${path} 第 ${i + 1} 项 Wordmark`);
  });
  return parsed as MetaFile;
}

function safeTarget(libraryDir: string, category: string, filename: string) {
  const categoryDir = resolve(libraryDir, category);
  const target = resolve(categoryDir, filename);
  if (!target.startsWith(`${categoryDir}/`) || basename(target) !== filename) throw new Error("目标路径越界");
  return target;
}

function normalizeUrl(value: string | undefined) {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error();
    return url.toString();
  } catch {
    throw new Error("官网必须是有效的 HTTP/HTTPS 地址");
  }
}

export function brandIdSeed(primaryFilename: string, title: string): string {
  const base = primaryFilename.replace(/\.svg$/i, "").replace(/_(wordmark|light|dark)$/i, "");
  return norm(base) || norm(title) || "brand";
}

export function uniqueBrandId(seed: string, taken: Set<string>): string {
  if (!taken.has(norm(seed))) return seed;
  let n = 2;
  while (taken.has(norm(`${seed}-${n}`))) n++;
  return `${seed}-${n}`;
}

const matchesTarget = (item: { id?: string; file: StoredAssetFile }, target: { id?: string; primary: StoredAssetFile }) =>
  target.id && item.id ? norm(item.id) === norm(target.id) : sameStored(item.file, target.primary);

function targetAsset(existing: ExistingAsset[], input: IngestAssetInput) {
  if (input.operation !== "update") return undefined;
  const target = input.target!;
  const byId = target.id ? existing.find((a) => a.id && norm(a.id) === norm(target.id!)) : undefined;
  if (byId) {
    if (byId.category !== input.category) throw new Error(`${input.title}: 不允许跨分类更新品牌（${byId.category} → ${input.category}）`);
    return byId;
  }
  return existing.find((a) => a.category === target.category && sameStored(a.file, target.primary));
}

export async function getExistingAssets(libraryDir = DEFAULT_LIBRARY_DIR): Promise<ExistingAsset[]> {
  const assets: ExistingAsset[] = [];
  if (!existsSync(libraryDir)) return assets;
  for (const category of await readdir(libraryDir)) {
    const dir = join(libraryDir, category);
    if (!(await stat(dir)).isDirectory()) continue;
    const metaPath = join(dir, "_meta.yaml");
    if (!existsSync(metaPath)) continue;
    for (const item of parseMeta(await readFile(metaPath, "utf8"), metaPath).items) {
      assets.push({
        ...(item.id ? { id: item.id } : {}),
        title: item.title,
        file: item.file,
        ...(item.wordmark ? { wordmark: item.wordmark } : {}),
        category,
        ...(item.url ? { url: item.url } : {}),
        ...(item.submitter ? { contributor: item.submitter } : {}),
      });
    }
  }
  return assets.sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
}

export async function getExistingIndex(libraryDir = DEFAULT_LIBRARY_DIR) {
  const assets = await getExistingAssets(libraryDir);
  return {
    files: assets.flatMap((i) => [...listStoredAssetFiles(i.file, `${i.title} 主 Logo`), ...listStoredAssetFiles(i.wordmark, `${i.title} Wordmark`)]),
    titles: assets.map((i) => i.title),
  };
}

const prepareVariant = (libraryDir: string, category: string, v: ResourceVariantInput) =>
  mapVariant(inputVariant(v), (r) => {
    const filename = validateSvgFilename(r.filename);
    return { filename, target: safeTarget(libraryDir, category, filename), svg: validateAndNormalizeSvg(r.svg) };
  });

export function ingestSvgAssets(inputs: IngestAssetInput[], options: IngestOptions = {}) {
  return serialize(async () => {
    if (!inputs.length) throw new Error("请选择至少一个品牌资产");
    const paths = resolveLibraryIndexPaths(options);
    const libraryDir = options.libraryDir ?? paths.libraryDir;
    const releasePath = options.releasePath ?? DEFAULT_RELEASE_DRAFT;
    const generateIndex = options.generateIndex ?? writeLibraryIndex;
    const prepared: PreparedAsset[] = [];
    const batchFiles = new Set<string>();
    const batchTitles = new Set<string>();

    for (const input of inputs) {
      const fallback = listVariantValues(inputVariant(input.primary))[0]?.filename || "草稿";
      if (input.operation === "update" && !input.target) throw new Error(`${input.title || fallback}: 更新请求缺少既有品牌目标`);
      if (!isCategoryFolder(input.category)) throw new Error(`${input.title || fallback}: 未知分类`);
      if (!input.title?.trim()) throw new Error(`${fallback}: 标题不能为空`);
      const categoryDir = resolve(libraryDir, input.category);
      if (!existsSync(categoryDir)) throw new Error(`${input.title.trim()}: 分类目录不存在`);

      const title = input.title.trim();
      const primary = prepareVariant(libraryDir, input.category, input.primary);
      const wordmark = input.wordmark ? prepareVariant(libraryDir, input.category, input.wordmark) : undefined;
      if (vRes(primary).some((l) => vRes(wordmark).some((r) => sameFile(l.filename, r.filename)))) {
        throw new Error(`${title}: 主 Logo 与 Wordmark 文件名不能相同`);
      }
      for (const r of [...vRes(primary), ...vRes(wordmark)]) {
        if (batchFiles.has(norm(r.filename))) throw new Error(`批次内文件重复: ${r.filename}`);
        batchFiles.add(norm(r.filename));
      }
      if (batchTitles.has(norm(title))) throw new Error(`批次内展示名称重复: ${title}`);
      batchTitles.add(norm(title));
      prepared.push({ input: { ...input, title }, primary, ...(wordmark ? { wordmark } : {}), url: normalizeUrl(input.url), metaPath: join(categoryDir, "_meta.yaml") });
    }

    const existingAssets = await getExistingAssets(libraryDir);
    const takenIds = new Set(existingAssets.map((e) => e.id).filter(Boolean).map((id) => norm(id!)));
    const batchTargets = new Set<ExistingAsset>();
    for (const asset of prepared) {
      const current = targetAsset(existingAssets, asset.input);
      if (asset.input.operation === "update" && !current) throw new Error(`${asset.input.title}: 待更新的品牌资产不存在`);
      if (current) {
        if (batchTargets.has(current)) throw new Error(`${asset.input.title}: 批次内重复更新同一品牌，请合并为一条草稿`);
        batchTargets.add(current);
      }
      const seedFile = current ? (listStoredAssetFiles(current.file)[0] ?? dispFile(asset.primary)) : dispFile(asset.primary);
      asset.brandId = current?.id ?? uniqueBrandId(brandIdSeed(seedFile, asset.input.title), takenIds);
      takenIds.add(norm(asset.brandId));

      const others = existingAssets.filter((e) => e !== current);
      const dupTitle = others.find((e) => norm(e.title) === norm(asset.input.title));
      if (dupTitle) throw new Error(`${asset.input.title}: 展示名称已存在于 ${dupTitle.category}/${listStoredAssetFiles(dupTitle.file)[0]}`);
      for (const r of allRes(asset)) {
        const dupFile = others.find((e) => [...listStoredAssetFiles(e.file), ...listStoredAssetFiles(e.wordmark)].some((f) => sameFile(f, r.filename)));
        if (dupFile) throw new Error(`${asset.input.title}: 文件名 ${r.filename} 已被 ${dupFile.title}（${dupFile.category}）使用`);
      }
    }

    const metaByPath = new Map<string, MetaFile>();
    for (const asset of prepared) {
      if (metaByPath.has(asset.metaPath)) continue;
      const raw = existsSync(asset.metaPath) ? await readFile(asset.metaPath, "utf8") : "";
      metaByPath.set(asset.metaPath, raw ? parseMeta(raw, asset.metaPath) : { items: [] });
    }

    const currentByAsset = new Map<PreparedAsset, { index: number; item?: MetaItem }>();
    for (const asset of prepared) {
      const meta = metaByPath.get(asset.metaPath)!;
      const idx = asset.input.operation === "update" ? meta.items.findIndex((i) => matchesTarget(i, asset.input.target!)) : -1;
      const cur = idx >= 0 ? meta.items[idx] : undefined;
      currentByAsset.set(asset, { index: idx, item: cur });
      const sameTitle = meta.items.some((i, ii) => ii !== idx && norm(i.title) === norm(asset.input.title));

      if (asset.input.operation === "add") {
        if (sameTitle || allRes(asset).some((r) => existsSync(r.target))) throw new Error(`${asset.input.title}: 标题或文件已存在`);
        continue;
      }
      if (!cur) throw new Error(`${asset.input.title}: 待更新的品牌资产不存在`);
      if (sameTitle) throw new Error(`${asset.input.title}: 标题已被其他资产使用`);
      if (parseStoredVariant(cur.file, `${asset.input.title} 主 Logo`).kind !== asset.primary.kind) {
        throw new Error(`${asset.input.title}: 更新主 Logo 时必须沿用现有资源形态（单一/亮暗双版本）`);
      }
      if (asset.wordmark) {
        if (cur.wordmark && parseStoredVariant(cur.wordmark, `${asset.input.title} Wordmark`).kind !== asset.wordmark.kind) {
          throw new Error(`${asset.input.title}: 更新 Wordmark 时必须沿用现有资源形态（单一/亮暗双版本）`);
        }
        for (const r of vRes(asset.wordmark)) {
          if (!(cur.wordmark && listStoredAssetFiles(cur.wordmark).some((f) => sameFile(f, r.filename))) && existsSync(r.target)) {
            throw new Error(`${asset.input.title}: Wordmark 文件 ${r.filename} 已存在`);
          }
        }
      } else if (cur.wordmark && vRes(asset.primary).some((r) => listStoredAssetFiles(cur.wordmark).some((f) => sameFile(f, r.filename)))) {
        throw new Error(`${asset.input.title}: 新主 Logo 文件名与保留的 Wordmark 冲突`);
      }
      for (const r of vRes(asset.primary)) {
        if (!listStoredAssetFiles(cur.file).some((f) => sameFile(f, r.filename)) && existsSync(r.target)) {
          throw new Error(`${asset.input.title}: 主 Logo 文件 ${r.filename} 已存在，无法用于替换`);
        }
      }
    }

    const staleTargets = new Set<string>();
    for (const asset of prepared) {
      const cur = currentByAsset.get(asset)!.item;
      if (!cur) continue;
      const kept = new Set(allRes(asset).map((r) => norm(r.filename)));
      const prev = asset.wordmark ? [...listStoredAssetFiles(cur.file), ...listStoredAssetFiles(cur.wordmark)] : listStoredAssetFiles(cur.file);
      for (const f of prev) if (!kept.has(norm(f))) staleTargets.add(join(dirname(asset.metaPath), f));
    }

    let releaseState = await readReleaseState(releasePath);
    const today = new Date().toISOString().slice(0, 10);
    prepared.forEach((asset, index) => {
      const meta = metaByPath.get(asset.metaPath)!;
      const { index: curIdx, item: cur } = currentByAsset.get(asset)!;
      const entry: MetaItem = {
        id: asset.brandId,
        title: asset.input.title,
        file: storedVar(asset.primary),
        ...(asset.wordmark ? { wordmark: storedVar(asset.wordmark) } : cur?.wordmark ? { wordmark: cur.wordmark } : {}),
        ...(asset.url ? { url: asset.url } : {}),
        ...(cur?.submitter ? { submitter: cur.submitter } : asset.input.contributor?.trim() ? { submitter: asset.input.contributor.trim() } : {}),
        addedAt: cur?.addedAt ?? today,
        ...(cur?.note ? { note: cur.note } : {}),
        ...(cur?.aliases?.length ? { aliases: cur.aliases } : {}),
      };
      if (asset.input.operation === "add") meta.items.push(entry);
      else meta.items[curIdx] = entry;

      const filename = dispFile(asset.primary);
      releaseState = appendReleaseItem(releaseState, {
        id: `${asset.input.category}:${filename}:${Date.now()}-${index}`,
        change: asset.input.operation,
        title: asset.input.title,
        filename,
        category: asset.input.category,
        ...(asset.input.contributor?.trim() ? { contributor: asset.input.contributor.trim() } : {}),
        createdAt: new Date().toISOString(),
      });
    });

    const referencedPaths = new Set<string>();
    const collectReferenced = (dir: string, item: { file: StoredAssetFile; wordmark?: StoredAssetFile }) => {
      for (const f of listStoredAssetFiles(item.file)) referencedPaths.add(norm(join(dir, f)));
      for (const f of item.wordmark ? listStoredAssetFiles(item.wordmark) : []) referencedPaths.add(norm(join(dir, f)));
    };
    for (const [metaPath, meta] of metaByPath) {
      for (const item of meta.items) collectReferenced(dirname(metaPath), item);
    }
    for (const existing of existingAssets) {
      const categoryDir = resolve(libraryDir, existing.category);
      if (metaByPath.has(join(categoryDir, "_meta.yaml"))) continue;
      for (const f of listStoredAssetFiles(existing.file)) referencedPaths.add(norm(join(categoryDir, f)));
      for (const f of existing.wordmark ? listStoredAssetFiles(existing.wordmark) : []) referencedPaths.add(norm(join(categoryDir, f)));
    }
    for (const stale of [...staleTargets]) {
      if (referencedPaths.has(norm(stale))) staleTargets.delete(stale);
    }

    const snapshots = new Map<string, Snapshot>();
    const snap = async (p: string) => { if (!snapshots.has(p)) snapshots.set(p, { path: p, content: await optRead(p) }); };
    const resources = prepared.flatMap(allRes);
    await Promise.all([
      ...resources.map((r) => snap(r.target)),
      ...[...metaByPath.keys()].map(snap),
      ...[...staleTargets].map(snap),
      snap(releasePath),
      snap(paths.svgOutput),
      snap(paths.svgJsonOutput),
      snap(paths.categoriesOutput),
      snap(paths.sitemapOutput),
      snap(paths.redirectsOutput),
    ]);

    const token = `${process.pid}-${Date.now()}`;
    const writes = [
      ...resources.map((r) => ({ path: r.target, content: r.svg })),
      ...[...metaByPath.entries()].map(([path, meta]) => ({ path, content: YAML.stringify(meta, { lineWidth: 0 }) })),
      { path: releasePath, content: `${JSON.stringify(releaseState, null, 2)}\n` },
    ];
    const temps = writes.map((w, i) => ({ ...w, temp: `${w.path}.${token}-${i}.tmp` }));

    try {
      await Promise.all(temps.map((w) => writeFile(w.temp, w.content, { encoding: "utf8", flag: "wx" })));
      for (const w of temps) await rename(w.temp, w.path);
      await Promise.all([...staleTargets].map((p) => rm(p, { force: true })));
      await generateIndex({
        libraryDir,
        svgOutput: paths.svgOutput,
        svgJsonOutput: paths.svgJsonOutput,
        categoriesOutput: paths.categoriesOutput,
        sitemapOutput: paths.sitemapOutput,
        redirectsOutput: paths.redirectsOutput,
      });
      return {
        count: prepared.length,
        fileCount: resources.length,
        paths: prepared.map((a) => `static/library/${a.input.category}/${dispFile(a.primary)}`),
        writtenPaths: resources.map((r) => r.target.replace(`${libraryDir}/`, "static/library/")),
        items: releaseState.active.items.slice(-prepared.length),
      };
    } catch (error) {
      await Promise.all([...snapshots.values()].map(restore));
      throw error;
    } finally {
      await Promise.all(temps.map((w) => rm(w.temp, { force: true })));
    }
  });
}

export async function ingestSvgAsset(input: IngestAssetInput, options: IngestOptions = {}) {
  const result = await ingestSvgAssets([input], options);
  return { path: result.paths[0], item: result.items[0] };
}
