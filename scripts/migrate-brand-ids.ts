/*
 * [INPUT]: 依赖 node:fs、static/library 各分类 _meta.yaml、YAML 与 admin/lib/library 的 brandIdSeed/uniqueBrandId 纯函数
 * [OUTPUT]: 对外提供纯函数 applyBrandIdMigrations（按条目实例逐个写回）与品牌 id 补写 CLI（默认 dry-run，--write 落盘）
 * [POS]: scripts 的品牌 id 灾难恢复/批量补齐工具，不进入日常新增流程；同名条目各自获得独立 id，写后全局唯一性自检
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import * as YAML from "yaml";
import {
  brandIdSeed,
  uniqueBrandId,
} from "../src/routes/admin/lib/library";

const LIBRARY_DIR = "static/library";

export interface MetaItem {
  id?: string;
  title: string;
  file: string | { light: string; dark: string };
}

export interface MetaFile {
  order?: number;
  items: MetaItem[];
}

export interface BrandIdAssignment {
  metaPath: string;
  index: number;
  title: string;
  id: string;
}

function primaryFilename(item: MetaItem): string {
  if (typeof item.file === "string") return item.file;
  return item.file.light ?? item.file.dark;
}

const normId = (id: string) => id.normalize("NFKC").toLocaleLowerCase();

export function applyBrandIdMigrations(
  source: Map<string, MetaFile>,
): { metas: Map<string, MetaFile>; assignments: BrandIdAssignment[] } {
  const metas = new Map<string, MetaFile>();
  const taken = new Set<string>();

  for (const [metaPath, meta] of source) {
    const cloned = structuredClone(meta);
    metas.set(metaPath, cloned);
    for (const item of cloned.items) {
      if (item.id) taken.add(normId(item.id));
    }
  }

  const assignments: BrandIdAssignment[] = [];
  for (const [metaPath, meta] of metas) {
    meta.items.forEach((item, index) => {
      if (item.id) return;
      const id = uniqueBrandId(brandIdSeed(primaryFilename(item), item.title), taken);
      taken.add(normId(id));
      item.id = id;
      assignments.push({ metaPath, index, title: item.title, id });
    });
  }

  return { metas, assignments };
}

export function assertUniqueBrandIds(metas: Iterable<MetaFile>): void {
  const seen = new Set<string>();
  for (const meta of metas) {
    for (const item of meta.items) {
      if (!item.id) continue;
      const key = normId(item.id);
      if (seen.has(key)) throw new Error(`品牌 id 重复: ${item.id}（${item.title}）`);
      seen.add(key);
    }
  }
}

async function listMetaPaths(): Promise<string[]> {
  const paths: string[] = [];
  for (const category of await readdir(LIBRARY_DIR)) {
    const metaPath = join(LIBRARY_DIR, category, "_meta.yaml");
    if (existsSync(metaPath)) paths.push(metaPath);
  }
  return paths.sort();
}

async function main() {
  const write = process.argv.includes("--write");
  const metas = new Map<string, MetaFile>();
  for (const metaPath of await listMetaPaths()) {
    metas.set(metaPath, YAML.parse(await readFile(metaPath, "utf8")) as MetaFile);
  }

  const { metas: nextMetas, assignments } = applyBrandIdMigrations(metas);

  if (!assignments.length) {
    console.log("✅ 所有品牌均已拥有稳定 id，无需迁移");
    return;
  }
  for (const { metaPath, title, id } of assignments) {
    console.log(`${metaPath}: ${title} → ${id}`);
  }

  if (!write) {
    console.log(`\n共 ${assignments.length} 个品牌待补 id（dry-run，加 --write 执行写入）`);
    return;
  }

  assertUniqueBrandIds(nextMetas.values());
  for (const [metaPath, meta] of nextMetas) {
    if (!assignments.some((a) => a.metaPath === metaPath)) continue;
    await writeFile(metaPath, `${YAML.stringify(meta, { lineWidth: 0 })}\n`, "utf8");
    console.log(`✏️ 已写入 ${metaPath}`);
  }
  console.log(`\n✅ 已为 ${assignments.length} 个品牌补写稳定 id（全局唯一性校验通过）`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
