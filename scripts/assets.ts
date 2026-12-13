/*
 * [INPUT]: 依赖 package.json 门禁、资产元数据与 normalize-wordmarks 的画布规范化入口
 * [OUTPUT]: 提供 pnpm assets CLI：check 编排全部只读门禁、sync 再生前端索引、summary 输出全库健康扫描、wordmark 规范化字标画布
 * [POS]: scripts 的统一资产 CLI，分派诊断、索引再生与字标画布规范化
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { spawnSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import * as YAML from "yaml";
import { normalizeWordmarks } from "./normalize-wordmarks";

const LIBRARY_DIR = "static/library";
type MetaItem = { id?: string; title: string; file: string | { light: string; dark: string }; wordmark?: string | { light: string; dark: string } };
const norm = (v: string) => v.normalize("NFKC").toLocaleLowerCase();
const refFiles = (v: MetaItem["file"] | undefined) => (!v ? [] : typeof v === "string" ? [v] : [v.light, v.dark]);

const runAll = (scripts: string[]) =>
  scripts.every((s) => (console.log(`\n$ pnpm ${s}`), spawnSync("pnpm", ["run", s], { stdio: "inherit", shell: process.platform === "win32" }).status === 0)) ? 0 : 1;

async function summary(): Promise<number> {
  const categories = (await readdir(LIBRARY_DIR, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name);
  const byTitle = new Map<string, Array<{ title: string; category: string }>>();
  const byId = new Map<string, Array<{ title: string; category: string }>>();
  const referenced = new Set<string>();
  const orphans: string[] = [];
  let missingId = 0, total = 0;

  for (const category of categories) {
    const dir = join(LIBRARY_DIR, category);
    const metaPath = join(dir, "_meta.yaml");
    if (!existsSync(metaPath)) continue;
    for (const item of (YAML.parse(await readFile(metaPath, "utf8")) as { items: MetaItem[] }).items) {
      total++;
      if (!item.id) missingId++;
      byTitle.set(norm(item.title), [...(byTitle.get(norm(item.title)) ?? []), { title: item.title, category }]);
      if (item.id) byId.set(norm(item.id), [...(byId.get(norm(item.id)) ?? []), { title: item.title, category }]);
      for (const f of [...refFiles(item.file), ...refFiles(item.wordmark)]) referenced.add(join(category, f));
    }
    for (const entry of await readdir(dir)) if (entry.endsWith(".svg") && !referenced.has(join(category, entry))) orphans.push(join(category, entry));
  }

  const dupTitles = [...byTitle.values()].filter((l) => l.length > 1);
  const dupIds = [...byId.values()].filter((l) => l.length > 1);
  console.log(`📦 品牌总数: ${total}（${categories.length} 个分类）\n${categories.sort().map((c) => `   ${c}`).join("\n")}`);
  console.log(`\n🆔 缺少稳定 id: ${missingId}\n🏝️  孤儿 SVG（磁盘存在但未被引用）: ${orphans.length}`);
  orphans.slice(0, 20).forEach((p) => console.log(`   ${p}`));
  if (orphans.length > 20) console.log(`   … 共 ${orphans.length} 个`);
  console.log(`\n🔁 重复标题: ${dupTitles.length}`);
  dupTitles.forEach((l) => console.log(`   ${l[0].title} → ${l.map((i) => i.category).join("、")}`));
  console.log(`🔁 重复 id: ${dupIds.length}`);
  dupIds.forEach((l) => console.log(`   ${l.map((i) => i.title).join("、")}`));
  return missingId || orphans.length || dupTitles.length || dupIds.length ? 1 : 0;
}

const cmd = process.argv[2];
(async () => {
  if (cmd === "check") return runAll(["check:library", "check:generated", "check:size", "check:static"]);
  if (cmd === "sync") return runAll(["generate:svg"]);
  if (cmd === "summary") return summary();
  if (cmd === "wordmark") return normalizeWordmarks(process.argv.slice(3), LIBRARY_DIR);
  console.log("用法: pnpm assets <check|sync|summary|wordmark>");
  console.log("字标: pnpm assets wordmark [SVG 文件或目录...] [--write]");
  return 1;
})().then((code) => (process.exitCode = code)).catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
