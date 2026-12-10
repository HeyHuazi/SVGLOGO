/*
 * [INPUT]: 依赖 static/library 全部分类 _meta.yaml、YAML 与 admin/lib/library 的 brandIdSeed/uniqueBrandId 纯函数
 * [OUTPUT]: 提供一次性惰性迁移 CLI，为全部存量品牌补写稳定 id；默认 dry-run，--write 实写
 * [POS]: scripts 的一次性灾难恢复/批量迁移工具，不进入日常新增流程；迁移后 check:generated 应无 diff
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import * as YAML from "yaml";
import {
  brandIdSeed,
  uniqueBrandId,
} from "../src/routes/admin/lib/library";

const LIBRARY_DIR = "static/library";

interface MetaItem {
  id?: string;
  title: string;
  file: string | { light: string; dark: string };
}

interface MetaFile {
  order?: number;
  items: MetaItem[];
}

function primaryFilename(item: MetaItem): string {
  if (typeof item.file === "string") return item.file;
  return item.file.light ?? item.file.dark;
}

async function listMetaPaths(): Promise<string[]> {
  const paths: string[] = [];
  for (const category of await readdir(LIBRARY_DIR)) {
    const metaPath = join(LIBRARY_DIR, category, "_meta.yaml");
    if (existsSync(metaPath)) paths.push(metaPath);
  }
  return paths;
}

async function main() {
  const write = process.argv.includes("--write");
  const metaPaths = await listMetaPaths();
  const metas = new Map<string, MetaFile>();
  const taken = new Set<string>();

  for (const metaPath of metaPaths) {
    const meta = YAML.parse(await readFile(metaPath, "utf8")) as MetaFile;
    metas.set(metaPath, meta);
    for (const item of meta.items)
      if (item.id) taken.add(item.id.normalize("NFKC").toLocaleLowerCase());
  }

  const assignments: Array<{ metaPath: string; title: string; id: string }> = [];
  for (const [metaPath, meta] of metas) {
    for (const item of meta.items) {
      if (item.id) continue;
      const seed = brandIdSeed(primaryFilename(item), item.title);
      const id = uniqueBrandId(seed, taken);
      taken.add(id.normalize("NFKC").toLocaleLowerCase());
      assignments.push({ metaPath, title: item.title, id });
    }
  }

  if (!assignments.length) {
    console.log("✅ 所有品牌均已拥有稳定 id，无需迁移");
    return;
  }
  for (const { metaPath, title, id } of assignments)
    console.log(`${metaPath}: ${title} → ${id}`);

  if (!write) {
    console.log(`\n共 ${assignments.length} 个品牌待补 id（dry-run，加 --write 执行写入）`);
    return;
  }

  for (const [metaPath, meta] of metas) {
    const idByTitle = new Map(
      assignments
        .filter((entry) => entry.metaPath === metaPath)
        .map((entry) => [entry.title, entry.id]),
    );
    if (!idByTitle.size) continue;
    for (const item of meta.items)
      if (!item.id && idByTitle.has(item.title))
        item.id = idByTitle.get(item.title)!;
    await writeFile(metaPath, `${YAML.stringify(meta, { lineWidth: 0 })}`, "utf8");
    console.log(`✏️ 已写入 ${metaPath}`);
  }
  console.log(`\n✅ 已为 ${assignments.length} 个品牌补写稳定 id`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
