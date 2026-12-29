/*
 * [INPUT]: 依赖 static/library 分类 YAML、src/config/categories 分类真相源、types/assets 资源规范与 Node 文件系统
 * [OUTPUT]: 对外提供 buildLibraryIndex、writeLibraryIndex 与索引路径解析能力；原子输出首屏精简索引 src/data/svgs.ts、全量 static/data/svgs.json、categories.ts、static/sitemap.xml 与根目录 _redirects
 * [POS]: server 的资产编译核心，被 Admin 入库事务、CLI 生成入口与生成漂移门禁共同消费
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import * as YAML from "yaml";
import { categoriesConfig, getCategoryByFolder } from "../config/categories";
import { PILOT_BRAND_IDS } from "../config/pilot-brands";
import {
  mapVariant,
  parseStoredVariant,
  serializeStoredVariant,
  type StoredAssetFile,
} from "../types/assets";

type MetaItem = {
  title: string;
  file: StoredAssetFile;
  wordmark?: StoredAssetFile;
  url?: string;
  addedAt?: string;
  id?: string;
  aliases?: string[];
  note?: string;
};
type MetaFile = { order?: number; items: MetaItem[] };
type RouteValue = StoredAssetFile;
type GeneratedSvg = {
  id: number;
  title: string;
  category: string;
  route: RouteValue;
  wordmark?: RouteValue;
  url?: string;
  addedAt?: string;
  brandId?: string;
  aliases?: string[];
  note?: string;
};

export interface LibraryIndexOptions {
  libraryDir?: string;
  svgOutput?: string;
  svgJsonOutput?: string;
  categoriesOutput?: string;
  sitemapOutput?: string;
  redirectsOutput?: string;
}

export interface LibraryIndexPaths {
  libraryDir: string;
  svgOutput: string;
  svgJsonOutput: string;
  categoriesOutput: string;
  sitemapOutput: string;
  redirectsOutput: string;
}

export interface LibraryIndexBuild extends LibraryIndexPaths {
  svgSource: string;
  svgJsonSource: string;
  categoriesSource: string;
  sitemapSource: string;
  redirectsSource: string;
  count: number;
}

const PROJECT_ROOT = process.cwd();
const SITE_ORIGIN = "https://svglogo.top";
const INITIAL_COUNT = 20;

export function resolveLibraryIndexPaths(
  options: LibraryIndexOptions = {},
): LibraryIndexPaths {
  const svgOutput = options.svgOutput ?? resolve(PROJECT_ROOT, "src/data/svgs.ts");
  return {
    libraryDir: options.libraryDir ?? resolve(PROJECT_ROOT, "static/library"),
    svgOutput,
    svgJsonOutput:
      options.svgJsonOutput ??
      (options.svgOutput
        ? resolve(dirname(options.svgOutput), "svgs.json")
        : resolve(PROJECT_ROOT, "static/data/svgs.json")),
    categoriesOutput:
      options.categoriesOutput ?? resolve(PROJECT_ROOT, "src/data/categories.ts"),
    sitemapOutput:
      options.sitemapOutput ??
      (options.svgOutput
        ? resolve(dirname(options.svgOutput), "sitemap.xml")
        : resolve(PROJECT_ROOT, "static/sitemap.xml")),
    redirectsOutput:
      options.redirectsOutput ??
      (options.svgOutput
        ? resolve(dirname(options.svgOutput), "_redirects")
        : resolve(PROJECT_ROOT, "_redirects")),
  };
}

function routeValue(file: StoredAssetFile, folder: string, context: string): RouteValue {
  return serializeStoredVariant(
    mapVariant(parseStoredVariant(file, context), (name) => `/library/${folder}/${name}`),
  );
}

function validUrl(value: string | undefined) {
  if (!value || value === "TODO") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? value : undefined;
  } catch {
    return undefined;
  }
}

async function readCategory(libraryDir: string, folder: string) {
  const config = getCategoryByFolder(folder);
  if (!config) throw new Error(`未知分类目录: ${folder}`);

  const metaPath = join(libraryDir, folder, "_meta.yaml");
  if (!existsSync(metaPath)) return { folder, order: 999, items: [] as Omit<GeneratedSvg, "id">[] };
  const meta = YAML.parse(await readFile(metaPath, "utf8")) as MetaFile | null;
  if (!meta || !Array.isArray(meta.items)) throw new Error(`${folder}/_meta.yaml 缺少 items 数组`);

  const items = meta.items.map((item, index) => {
    if (!item?.title || !item.file) {
      throw new Error(`${folder}/_meta.yaml 第 ${index + 1} 项缺少 title 或 file`);
    }
    const url = validUrl(item.url);
    return {
      title: item.title,
      category: config.dataName,
      route: routeValue(item.file, folder, `${folder}/${item.title} 主 Logo`),
      ...(item.wordmark
        ? { wordmark: routeValue(item.wordmark, folder, `${folder}/${item.title} Wordmark`) }
        : {}),
      ...(url ? { url } : {}),
      ...(item.addedAt ? { addedAt: item.addedAt } : {}),
      ...(item.id ? { brandId: item.id } : {}),
      ...(Array.isArray(item.aliases) && item.aliases.length
        ? { aliases: item.aliases.filter((a): a is string => typeof a === "string" && Boolean(a.trim())).map((a) => a.trim()) }
        : {}),
      ...(typeof item.note === "string" && item.note.trim() ? { note: item.note.trim() } : {}),
    };
  });
  return { folder, order: meta.order ?? 999, items };
}

function sortByLatest(list: GeneratedSvg[]) {
  return [...list].sort((a, b) => {
    if (a.addedAt && b.addedAt) return b.addedAt.localeCompare(a.addedAt);
    if (a.addedAt) return -1;
    if (b.addedAt) return 1;
    return b.id - a.id;
  });
}

function readLastUpdated(changelogPath = resolve(PROJECT_ROOT, "src/data/changelog.json")): string {
  try {
    if (!existsSync(changelogPath)) return "—";
    const raw = JSON.parse(readFileSync(changelogPath, "utf8")) as {
      releases?: Array<{ date: string }>;
      legacy?: Array<{ date: string }>;
    };
    const dates = [...(raw.releases ?? []), ...(raw.legacy ?? [])].map((e) => e.date).filter(Boolean);
    return dates.sort((a, b) => b.localeCompare(a))[0] ?? "—";
  } catch {
    return "—";
  }
}

function generateSvgsModule(svgs: GeneratedSvg[], lastUpdated: string) {
  const initialSvgs = sortByLatest(svgs).slice(0, INITIAL_COUNT);
  const heroSvgs = svgs.slice(-INITIAL_COUNT).map(({ title, route }) => ({ title, route }));
  const exampleTitles = [
    ...new Set(svgs.map((s) => s.title).filter((t) => /^[一-龥A-Za-z0-9]{2,5}$/.test(t))),
  ].slice(0, 30);

  return `/**
 * [INPUT]: 依赖 src/server/library-index 生成的首屏切片与 static/data/svgs.json 全量索引
 * [OUTPUT]: 对外提供首屏 initialSvgs、Hero heroSvgs、totalSvgCount、lastUpdated、exampleTitles 与全量懒加载器 loadAllSvgs
 * [POS]: data 的轻量运行入口，首屏零请求渲染，完整索引按需从 CDN 拉取并单次缓存
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
// 自动生成，请勿手动编辑
import type { iSVG } from '../types/svg';

export const totalSvgCount = ${svgs.length};
export const lastUpdated = ${JSON.stringify(lastUpdated)};
export const initialSvgs: iSVG[] = ${JSON.stringify(initialSvgs)};
export const heroSvgs: Pick<iSVG, 'title' | 'route'>[] = ${JSON.stringify(heroSvgs)};
export const exampleTitles: string[] = ${JSON.stringify(exampleTitles)};

let allSvgsPromise: Promise<iSVG[]> | null = null;
export function loadAllSvgs(): Promise<iSVG[]> {
  return (allSvgsPromise ??= fetch('/data/svgs.json')
    .then((r) => {
      if (!r.ok) throw new Error(\`索引加载失败 (\${r.status})\`);
      return r.json() as Promise<iSVG[]>;
    })
    .catch((err) => {
      allSvgsPromise = null;
      throw err;
    }));
}
`;
}

function generateCategories(svgs: GeneratedSvg[]) {
  const counts = new Map<string, number>();
  for (const svg of svgs) counts.set(svg.category, (counts.get(svg.category) ?? 0) + 1);

  const entries = categoriesConfig
    .filter((category) => counts.has(category.dataName))
    .sort((a, b) => {
      if (a.folder === "other") return 1;
      if (b.folder === "other") return -1;
      return (counts.get(b.dataName) ?? 0) - (counts.get(a.dataName) ?? 0);
    })
    .map(
      (c) =>
        `  { name: ${JSON.stringify(c.displayName)}, slug: ${JSON.stringify(c.dataName)}, count: ${counts.get(c.dataName) ?? 0} }`,
    );

  return `/**
 * [INPUT]: 依赖 src/server/library-index 与 src/config/categories 的分类统计
 * [OUTPUT]: 对外提供 CategoryEntry 类型与 categories 分类计数数组
 * [POS]: data 的生成分类索引，被布局、侧边栏与分类导航消费
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
// 自动生成，请勿手动编辑
export interface CategoryEntry {
  name: string;
  slug: string;
  count: number;
}

export const categories: CategoryEntry[] = [
${entries.join(",\n")}
];
`;
}

function toIsoDate(value: string): string | null {
  const normalized = value.trim().replace(/\./g, "-");
  return /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? normalized : null;
}

function generateSitemap(lastUpdated: string) {
  const lastmod = toIsoDate(lastUpdated);
  const routes = [
    { loc: `${SITE_ORIGIN}/`, changefreq: "daily", priority: "1.0" },
    { loc: `${SITE_ORIGIN}/about`, changefreq: "monthly", priority: "0.8" },
    ...PILOT_BRAND_IDS.map((brandId) => ({
      loc: `${SITE_ORIGIN}/logo/${brandId}`,
      changefreq: "monthly",
      priority: "0.7",
    })),
  ];
  const entries = routes.map(
    (r) => `  <url>
    <loc>${r.loc}</loc>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}
  </url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`;
}

function generateRedirects() {
  const rules = categoriesConfig.map(
    (c) =>
      `/directory/${encodeURIComponent(c.dataName)} /?category=${encodeURIComponent(c.displayName)} 301`,
  );
  return `# 自动生成，请勿手动编辑（真相源: src/config/categories.ts）
# 旧分类目录外链兼容（Cloudflare Pages 边缘 301，零 Worker 冷启动）
${rules.join("\n")}
`;
}

export async function buildLibraryIndex(
  options: LibraryIndexOptions = {},
): Promise<LibraryIndexBuild> {
  const paths = resolveLibraryIndexPaths(options);
  const folders = await readdir(paths.libraryDir, { withFileTypes: true });
  const categories = await Promise.all(
    folders
      .filter((entry) => entry.isDirectory())
      .map((entry) => readCategory(paths.libraryDir, basename(entry.name))),
  );
  categories.sort((a, b) => a.order - b.order);
  const svgs: GeneratedSvg[] = categories
    .flatMap((category) => category.items)
    .map((item, index) => ({ id: index + 1, ...item }));
  const lastUpdated = readLastUpdated();
  return {
    ...paths,
    svgSource: generateSvgsModule(svgs, lastUpdated),
    svgJsonSource: JSON.stringify(svgs),
    categoriesSource: generateCategories(svgs),
    sitemapSource: generateSitemap(lastUpdated),
    redirectsSource: generateRedirects(),
    count: svgs.length,
  };
}

async function readOptional(path: string) {
  return existsSync(path) ? readFile(path, "utf8") : undefined;
}

async function restore(path: string, content: string | undefined) {
  if (content === undefined) await rm(path, { force: true });
  else await writeFile(path, content, "utf8");
}

export async function writeLibraryIndex(options: LibraryIndexOptions = {}) {
  const build = await buildLibraryIndex(options);
  const targets = [
    { path: build.svgOutput, content: build.svgSource },
    { path: build.svgJsonOutput, content: build.svgJsonSource },
    { path: build.categoriesOutput, content: build.categoriesSource },
    { path: build.sitemapOutput, content: build.sitemapSource },
    { path: build.redirectsOutput, content: build.redirectsSource },
  ];
  const originals = await Promise.all(targets.map((t) => readOptional(t.path)));
  const token = `${process.pid}-${Date.now()}`;
  const temps = targets.map((t) => `${t.path}.${token}.tmp`);
  const committed: number[] = [];

  try {
    await Promise.all(targets.map((t) => mkdir(dirname(t.path), { recursive: true })));
    await Promise.all(
      targets.map((t, i) => writeFile(temps[i], t.content, { encoding: "utf8", flag: "wx" })),
    );
    for (let i = 0; i < targets.length; i++) {
      await rename(temps[i], targets[i].path);
      committed.push(i);
    }
    return build;
  } catch (error) {
    await Promise.all(committed.map((i) => restore(targets[i].path, originals[i])));
    throw error;
  } finally {
    await Promise.all(temps.map((tmp) => rm(tmp, { force: true })));
  }
}
