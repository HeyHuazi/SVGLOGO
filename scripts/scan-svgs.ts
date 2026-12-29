/*
 * [INPUT]: 依赖 static/library、分类 YAML 与 title-mappings 品牌标题映射
 * [OUTPUT]: 提供只读资产一致性检查（跳过登记为旧链接兼容保留的退役文件并单列信息）、--write 补录孤儿 SVG 与缺失 Wordmark 关联
 * [POS]: scripts 的资产事实门禁与维护恢复工具，不参与 Admin 日常入库
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { readdir, stat, readFile, writeFile } from "node:fs/promises";
import { join, basename, parse } from "node:path";
import { existsSync } from "node:fs";
import * as YAML from "yaml";

const LIBRARY_DIR = join(process.cwd(), "static/library");
const writeChanges = process.argv.includes("--write");

// 从 _meta.yaml 撤下错配/合并行后仍保留在磁盘上的历史文件，确保旧外链与缓存访问不 404。
// 它们不进索引、不被 --write 自动补录，也不计入孤儿新增失败；清理前须先确认外链引用为零。
const LEGACY_RETAINED_FILES = new Set([
  "school/CHU.svg",
  "school/CHU_wordmark.svg",
  "school/JNU.svg",
  "school/JiangNanDaXue_wordmark.svg",
]);

const extractTitle = (filename: string, mappings: Record<string, string>) => {
  const base = parse(filename).name.replace(/_wordmark$/i, "");
  const key = base.toLowerCase().replace(/[-_\s]/g, "");
  return (
    mappings[key] ??
    base.replace(/[-_]/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ")
  );
};

async function scanCategory(categoryDir: string, mappings: Record<string, string>) {
  const metaFile = join(categoryDir, "_meta.yaml");
  const meta: { items: any[] } = existsSync(metaFile) ? YAML.parse(await readFile(metaFile, "utf-8")) || { items: [] } : { items: [] };
  const svgFiles = (await readdir(categoryDir)).filter((f) => f.endsWith(".svg") && !f.startsWith("."));
  const recorded = new Set<string>();
  const seenLower = new Map<string, string>();
  const duplicatedRefs: string[] = [];

  for (const item of meta.items) {
    const refs = [
      ...(typeof item.file === "string" ? [item.file] : [item.file?.dark, item.file?.light]),
      ...(typeof item.wordmark === "string" ? [item.wordmark] : [item.wordmark?.dark, item.wordmark?.light]),
    ].filter(Boolean) as string[];
    for (const f of refs) {
      recorded.add(f);
      const prev = seenLower.get(f.toLowerCase());
      if (prev && prev !== item.title) duplicatedRefs.push(`${f}（${prev} / ${item.title}）`);
      else if (!prev) seenLower.set(f.toLowerCase(), item.title);
    }
  }

  const categoryName = basename(categoryDir);
  const svgSet = new Set(svgFiles);
  const retainedUnindexed = svgFiles.filter((f) => !recorded.has(f) && LEGACY_RETAINED_FILES.has(`${categoryName}/${f}`));
  const newFiles = svgFiles.filter((f) => !recorded.has(f) && !LEGACY_RETAINED_FILES.has(`${categoryName}/${f}`));
  const deletedItems = [...recorded].filter((f) => !svgSet.has(f));
  const newItems = newFiles
    .filter((f) => !f.includes("_wordmark"))
    .map((file) => {
      const wm = svgFiles.find((f) => f.startsWith(`${parse(file).name}_wordmark`));
      return { title: extractTitle(file, mappings), file, url: "TODO", ...(wm ? { wordmark: wm } : {}) };
    });

  const updatedWordmarks: string[] = [];
  for (const wm of newFiles.filter((f) => f.includes("_wordmark"))) {
    const mainFile = svgFiles.find((f) => parse(f).name === parse(wm).name.replace(/_wordmark$/i, "") && !f.includes("_wordmark"));
    const item = mainFile && meta.items.find((i) => typeof i.file === "string" && i.file === mainFile);
    if (item && !item.wordmark) { item.wordmark = wm; updatedWordmarks.push(wm); }
  }
  return { name: categoryName, metaFile, meta, newItems, deletedItems, updatedWordmarks, duplicatedRefs, retainedUnindexed };
}

async function main() {
  console.log("🔍 扫描目录: static/library/\n━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
  const mappings: Record<string, string> = await readFile(join(process.cwd(), "scripts/title-mappings.json"), "utf-8").then(JSON.parse).catch(() => ({}));
  let totalNew = 0, totalDeleted = 0, totalWm = 0, totalDup = 0;

  for (const category of await readdir(LIBRARY_DIR)) {
    const dir = join(LIBRARY_DIR, category);
    if (!(await stat(dir)).isDirectory()) continue;
    const res = await scanCategory(dir, mappings);
    if (!res.newItems.length && !res.deletedItems.length && !res.updatedWordmarks.length && !res.duplicatedRefs.length && !res.retainedUnindexed.length) continue;

    console.log(`📂 ${res.name}/`);
    if (res.newItems.length) { console.log(`  ✅ 新增: ${res.newItems.length} 个文件`); res.newItems.forEach((i) => console.log(`     → ${i.file}`)); }
    if (res.updatedWordmarks.length) { console.log(`  🔗 补充 wordmark: ${res.updatedWordmarks.length} 个`); res.updatedWordmarks.forEach((f) => console.log(`     → ${f}`)); }
    if (res.deletedItems.length) { console.log(`  ⚠️  缺失: ${res.deletedItems.length} 个文件`); res.deletedItems.forEach((f) => console.log(`     ✗ ${f}`)); }
    if (res.duplicatedRefs.length) { console.log(`  ⚠️  重复引用（大小写折叠后冲突）: ${res.duplicatedRefs.length} 处`); res.duplicatedRefs.forEach((r) => console.log(`     ✗ ${r}`)); }
    if (res.retainedUnindexed.length) console.log(`  ℹ️  旧链接保留文件（不索引）: ${res.retainedUnindexed.join(", ")}`);
    if (writeChanges && (res.newItems.length || res.updatedWordmarks.length)) {
      res.meta.items.push(...res.newItems);
      await writeFile(res.metaFile, YAML.stringify(res.meta, { lineWidth: 0, defaultStringType: "PLAIN", defaultKeyType: "PLAIN" }), "utf-8");
      console.log("  📝 已更新: _meta.yaml");
    }
    console.log("");
    totalNew += res.newItems.length; totalDeleted += res.deletedItems.length; totalWm += res.updatedWordmarks.length; totalDup += res.duplicatedRefs.length;
  }

  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━\n📊 统计:\n  新增: ${totalNew} 个\n  缺失: ${totalDeleted} 个\n  待关联 Wordmark: ${totalWm} 个\n  重复引用: ${totalDup} 处`);
  if (totalNew) console.log("\n⚠️  提示: 请检查 _meta.yaml 并补充必要信息（如 URL）");
  if (totalDup) console.log("\nℹ️  提示: 存在重复引用（同一文件被多条目共享，如预警图标别名），不影响校验结果");
  if (!writeChanges && (totalNew || totalDeleted || totalWm)) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
