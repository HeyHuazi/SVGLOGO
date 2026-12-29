/*
 * [INPUT]: 依赖 config/pilot-brands 的 PILOT_BRAND_IDS 试点标识清单
 * [OUTPUT]: 对外提供静态预渲染声明 prerender = true 与预渲染参数 entries（仅 30 个试点 brandId）
 * [POS]: routes/logo/[brandId] 的预渲染参数声明，保证生产静态构建产出全部试点详情页且非试点不进入预渲染
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { PILOT_BRAND_IDS } from "@/config/pilot-brands";

export const prerender = true;

export function entries(): Array<{ brandId: string }> {
  return PILOT_BRAND_IDS.map((brandId) => ({ brandId }));
}
