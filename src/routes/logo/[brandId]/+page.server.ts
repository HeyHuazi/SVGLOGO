/*
 * [INPUT]: 依赖 @sveltejs/kit error、$types PageServerLoad 与 server/pilot-brands 的详情/摘要查询
 * [OUTPUT]: 对外提供返回公开 DTO detail 与全部试点摘要 pilots 的服务端 load，非试点 brandId 抛出 404
 * [POS]: routes/logo/[brandId] 的服务端数据入口，预渲染期执行；只向客户端返回白名单 DTO，不泄露 submitter 等字段
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { error } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";
import { getPilotBrandDetail, listPilotBrandSummaries } from "@/server/pilot-brands";

export const load: PageServerLoad = async ({ params }) => {
  const detail = await getPilotBrandDetail(params.brandId);
  if (!detail) {
    throw error(404, "该品牌暂未开放独立详情页");
  }
  const pilots = await listPilotBrandSummaries();
  return { detail, pilots };
};
