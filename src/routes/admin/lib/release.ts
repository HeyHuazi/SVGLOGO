/*
 * [INPUT]: 依赖 release draft、结构化 changelog 与 node 文件系统
 * [OUTPUT]: 对外提供本地发布草稿读写、条目登记、单条移出、整批清空与幂等 changelog 发布
 * [POS]: routes/admin/lib 的版本发布领域，只维护本地 journal 与更新日志，不执行资产删除、Git、构建或远程同步
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { ReleaseChangeItem, ReleaseEntry } from "@/data/changelog";

export type ReleaseChange = "add" | "update" | "remove";
export interface ReleaseDraftItem { id: string; change: ReleaseChange; title: string; filename: string; category: string; contributor?: string; createdAt: string }
export interface ReleaseState { schemaVersion: 1; active: { version: string; date: string; summary: string; items: ReleaseDraftItem[] }; publishing?: { release: ReleaseEntry } | null }

export const DEFAULT_RELEASE_DRAFT = resolve(process.cwd(), "src/data/release-draft.json");
const DEFAULT_CHANGELOG = resolve(process.cwd(), "src/data/changelog.json");
const emptyActive = () => ({ version: "", date: "", summary: "", items: [] as ReleaseDraftItem[] });
export const EMPTY_RELEASE_STATE: ReleaseState = { schemaVersion: 1, active: emptyActive(), publishing: null };

async function atomicJson(path: string, value: unknown) {
  const temp = `${path}.${process.pid}-${Date.now()}.tmp`;
  try {
    await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, { encoding: "utf8", flag: "wx" });
    await rename(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
}

export async function readReleaseState(path = DEFAULT_RELEASE_DRAFT): Promise<ReleaseState> {
  try {
    const raw = JSON.parse(await readFile(path, "utf8")) as ReleaseState & Record<string, unknown>;
    return {
      schemaVersion: 1,
      active: { ...raw.active, items: raw.active.items.map(({ source: _, ...item }: ReleaseDraftItem & { source?: unknown }) => item) },
      publishing: raw.publishing ? { release: raw.publishing.release } : null,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return structuredClone(EMPTY_RELEASE_STATE);
  }
}

export const writeReleaseStateAtomic = (state: ReleaseState, path = DEFAULT_RELEASE_DRAFT) => atomicJson(path, state);

export function appendReleaseItem(state: ReleaseState, item: ReleaseDraftItem): ReleaseState {
  if (state.active.items.some((c) => c.category === item.category && c.filename === item.filename && c.change === item.change)) {
    throw new Error("该图标已存在于本次更新");
  }
  return { ...state, active: { ...state.active, items: [...state.active.items, item] } };
}

const assertMutable = (s: ReleaseState) => { if (s.publishing) throw new Error("发布进行中，暂不能修改批次"); };

export async function removeReleaseDraftItem(id: string, path = DEFAULT_RELEASE_DRAFT) {
  if (!id.trim()) throw new Error("缺少要移出的更新条目");
  const state = await readReleaseState(path);
  assertMutable(state);
  if (!state.active.items.some((i) => i.id === id)) throw new Error("本次更新中不存在该条目");
  const next = { ...state, active: { ...state.active, items: state.active.items.filter((i) => i.id !== id) } };
  await writeReleaseStateAtomic(next, path);
  return next;
}

export async function clearReleaseDraft(path = DEFAULT_RELEASE_DRAFT) {
  const state = await readReleaseState(path);
  assertMutable(state);
  const next = { ...state, active: emptyActive() };
  await writeReleaseStateAtomic(next, path);
  return next;
}

export async function updateReleaseDraft(active: ReleaseState["active"]) {
  const state = await readReleaseState();
  assertMutable(state);
  const next = { ...state, active };
  await writeReleaseStateAtomic(next);
  return next;
}

function toReleaseEntry(state: ReleaseState): ReleaseEntry {
  const groups: ReleaseEntry["changes"] = { added: [], updated: [], removed: [] };
  const mapKey = { add: "added", update: "updated", remove: "removed" } as const;
  for (const i of state.active.items) {
    const val: ReleaseChangeItem = { title: i.title, filename: i.filename, category: i.category, ...(i.contributor ? { contributor: i.contributor } : {}) };
    groups[mapKey[i.change]].push(val);
  }
  return {
    version: state.active.version,
    date: state.active.date,
    summary: state.active.summary,
    changes: groups,
    contributors: [...new Set(state.active.items.map((i) => i.contributor).filter(Boolean))] as string[],
  };
}

export async function publishReleaseBatch() {
  let state = await readReleaseState();
  if (!state.publishing) {
    if (!/^\d+\.\d+\.\d+$/.test(state.active.version)) throw new Error("版本号必须是 x.y.z");
    if (!/^\d{4}\.\d{2}\.\d{2}$/.test(state.active.date)) throw new Error("日期必须是 YYYY.MM.DD");
    if (!state.active.summary.trim()) throw new Error("请填写本次更新说明");
    if (!state.active.items.length) throw new Error("本次更新没有条目");
    state.publishing = { release: toReleaseEntry(state) };
    await writeReleaseStateAtomic(state);
  }
  const { release } = state.publishing;
  const changelog = JSON.parse(await readFile(DEFAULT_CHANGELOG, "utf8"));
  const existing = changelog.releases.find((e: ReleaseEntry) => e.version === release.version);
  if (existing && JSON.stringify(existing) !== JSON.stringify(release)) throw new Error("同版本更新日志内容冲突");
  if (!existing) {
    changelog.releases.unshift(release);
    await atomicJson(DEFAULT_CHANGELOG, changelog);
  }
  state = { ...(await readReleaseState()), active: emptyActive(), publishing: null };
  await writeReleaseStateAtomic(state);
  return state;
}
