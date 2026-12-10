/*
 * [INPUT]: 依赖 SvelteKit multipart RequestHandler、dev 环境保护、共享 SVG 上限、types/assets 变体契约与 admin/lib 品牌事务
 * [OUTPUT]: 对外提供 POST /admin/api/upload，接收 single/themed 主 Logo 加可选 Wordmark 的完整品牌草稿
 * [POS]: routes/admin/api 的 multipart 适配器，只验证资源槽位协议并组装聚合，不重复 SVG 内容校验和写盘规则
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import type { AssetVariant, StoredAssetFile } from "@/types/assets";
import { SVG_SIZE_LIMIT_BYTES } from "@/config/svg";
import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { assertAdminRequest } from "../../lib/guard";

type ResourceMeta = { kind: "single"; filename: string } | { kind: "themed"; lightFilename: string; darkFilename: string };
interface DraftMeta { id: string; operation: "add" | "update"; target?: { id?: string; category: string; primary: StoredAssetFile }; title: string; primary: ResourceMeta; wordmark?: ResourceMeta; category: string; url?: string; contributor?: string }

function requireSvg(files: Map<string, File>, key: string, label: string) {
  const file = files.get(key);
  if (!file) throw new Error(`${label}: 缺少 SVG 文件`);
  if (file.size > SVG_SIZE_LIMIT_BYTES) throw new Error(`${file.name}: SVG 文件超过 200KB`);
  return file;
}

async function parseResource(files: Map<string, File>, id: string, role: "primary" | "wordmark", meta: ResourceMeta, label: string): Promise<AssetVariant<{ svg: string; filename: string }>> {
  if (!meta || (meta.kind !== "single" && meta.kind !== "themed")) throw new Error(`${label}: 资源类型无效`);
  if (meta.kind === "single") {
    const file = requireSvg(files, `${role}:single:${id}`, label);
    return { kind: "single", file: { svg: await file.text(), filename: String(meta.filename ?? "").trim() } };
  }
  const [light, dark] = [requireSvg(files, `${role}:light:${id}`, `${label}（亮色界面）`), requireSvg(files, `${role}:dark:${id}`, `${label}（暗色界面）`)];
  return {
    kind: "themed",
    light: { svg: await light.text(), filename: String(meta.lightFilename ?? "").trim() },
    dark: { svg: await dark.text(), filename: String(meta.darkFilename ?? "").trim() },
  };
}

export const POST: RequestHandler = async ({ request }) => {
  assertAdminRequest(request, true);
  try {
    const form = await request.formData();
    const raw = form.get("drafts");
    if (typeof raw !== "string") throw new Error("缺少上传草稿");
    const drafts = JSON.parse(raw) as DraftMeta[];
    if (!Array.isArray(drafts) || !drafts.length) throw new Error("请选择至少一个品牌资产");

    const files = new Map<string, File>();
    for (const [k, v] of form.entries()) if (v instanceof File) files.set(k, v);

    const inputs = await Promise.all(
      drafts.map(async (d) => {
        if (d.operation !== "add" && d.operation !== "update") throw new Error("操作类型无效");
        if (d.operation === "update" && !d.target) throw new Error("更新草稿缺少既有品牌目标");
        const title = String(d.title ?? "").trim();
        return {
          operation: d.operation,
          ...(d.target ? { target: d.target } : {}),
          primary: await parseResource(files, d.id, "primary", d.primary, title || "草稿主 Logo"),
          ...(d.wordmark ? { wordmark: await parseResource(files, d.id, "wordmark", d.wordmark, `${title || "草稿"} Wordmark`) } : {}),
          title,
          category: String(d.category ?? "").trim(),
          url: String(d.url ?? "").trim(),
          contributor: String(d.contributor ?? "").trim(),
        };
      }),
    );

    const { ingestSvgAssets } = await import("../../lib/library");
    return json({ ok: true, ...(await ingestSvgAssets(inputs)) });
  } catch (cause) {
    return json({ ok: false, error: cause instanceof Error ? cause.message : "上传失败" }, { status: 400 });
  }
};
