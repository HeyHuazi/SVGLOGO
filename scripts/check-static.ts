/*
 * [INPUT]: 依赖 src/server/library-index 的生成产物清单与 static 运行资产引用扫描
 * [OUTPUT]: 提供 pnpm check:static 只读孤儿门禁，扫描 static/images、static/fonts、static/data 中的零引用静态文件
 * [POS]: scripts 的静态资产卫生门禁，与资产库门禁共同守住部署产物零冗余
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const SCAN_DIRS = ["static/images", "static/fonts", "static/data"] as const;
const ROOT_STATIC_ASSETS = ["static/manifest.json"] as const;

// 被压缩进 CSS 的字体引用（@font-face url）与运行时动态路径需要特殊别名
const ALIASES: Record<string, string[]> = {
  "GeistMonoVariableVF.woff2": ["/fonts/GeistMonoVariableVF.woff2"],
};

// 站点代码与配置的引用源；只有自身被 src/scripts 引用的配置（如 manifest.json）才进入二次引用扫描
const SOURCE_DIRS = ["src", "scripts"] as const;
const SOURCE_FILES = ["static/sitemap.xml", "README.md", ".gitignore"] as const;

// Tailwind 任意值（如 bg-[url('/images/x.svg')]）与 URL 引用统一按「文件名或带路径变体」匹配
function referenced(corpus: string, dir: string, name: string) {
  const webPath = `/${dir.replace(/^static\//, "")}/${name}`;
  return corpus.includes(webPath) || corpus.includes(name) || (ALIASES[name] ?? []).some((alias) => corpus.includes(alias));
}

async function listFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (entry.isDirectory()) out.push(...(await listFiles(join(dir, entry.name))));
    else out.push(join(dir, entry.name));
  }
  return out;
}

async function readAll() {
  const parts: string[] = [];
  for (const dir of SOURCE_DIRS) {
    for (const file of await listFiles(dir)) {
      parts.push(await readFile(file, "utf8").catch(() => ""));
    }
  }
  for (const file of SOURCE_FILES) {
    parts.push(await readFile(file, "utf8").catch(() => ""));
  }
  return parts.join("\n");
}

async function main() {
  const codeCorpus = await readAll();
  const orphans: string[] = [];

  // 根级静态资产必须被 src/scripts 显式引用，只有被引用的清单才允许传递引用内部图标
  let corpus = codeCorpus;
  for (const file of ROOT_STATIC_ASSETS) {
    const name = file.split("/").pop()!;
    if (codeCorpus.includes(`/${name}`) || codeCorpus.includes(name)) {
      corpus += `\n${await readFile(file, "utf8").catch(() => "")}`;
    } else {
      orphans.push(file);
    }
  }

  for (const dir of SCAN_DIRS) {
    for (const file of await listFiles(dir)) {
      const name = file.split("/").pop()!;
      if (!referenced(corpus, dir, name)) orphans.push(file);
    }
  }

  console.log(`🔎 扫描 ${SCAN_DIRS.join(" / ")}`);
  if (!orphans.length) {
    console.log(`✅ 未发现零引用静态文件（fonts/images/data 均为线上运行资产）`);
    return;
  }
  console.log(`⛔ 发现 ${orphans.length} 个零引用静态文件：`);
  for (const file of orphans) console.log(`   ✗ ${file}`);
  process.exitCode = 1;
}

void main();
