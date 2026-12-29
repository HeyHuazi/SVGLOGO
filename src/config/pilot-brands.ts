/*
 * [INPUT]: 依赖 types/assets 的 StoredAssetFile 类型（仅类型，零运行时依赖）
 * [OUTPUT]: 对外提供 30 个品牌详情页试点清单 PILOT_BRANDS、PILOT_BRAND_IDS 与首页卡片详情链接查询 getPilotDetailHref
 * [POS]: config 的详情页试点真相源，被详情路由 entries/sitemap 生成器、服务端试点数据读取器与首页 svgCard 详情入口共同消费
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import type { StoredAssetFile } from "@/types/assets";

export interface PilotBrandConfig {
  brandId: string;
  titleEn: string;
  primaryRoute: string;
  previewNote?: string;
}

export const PILOT_BRANDS: readonly PilotBrandConfig[] = [
  { brandId: "sisu", titleEn: "Shanghai International Studies University", primaryRoute: "/library/school/SISU.svg" },
  { brandId: "bupt", titleEn: "Beijing University of Posts and Telecommunications", primaryRoute: "/library/school/BUPT.svg" },
  { brandId: "heu", titleEn: "Harbin Engineering University", primaryRoute: "/library/school/HEU.svg" },
  { brandId: "ecust", titleEn: "East China University of Science and Technology", primaryRoute: "/library/school/ECUST.svg" },
  { brandId: "nenu", titleEn: "Northeast Normal University", primaryRoute: "/library/school/NENU.svg" },
  { brandId: "ncepu", titleEn: "North China Electric Power University", primaryRoute: "/library/school/NCEPU.svg" },
  { brandId: "njupt", titleEn: "Nanjing University of Posts and Telecommunications", primaryRoute: "/library/school/NJUPT.svg" },
  { brandId: "buaa", titleEn: "Beihang University", primaryRoute: "/library/school/BUAA.svg" },
  { brandId: "hust", titleEn: "Huazhong University of Science and Technology", primaryRoute: "/library/school/HUST.svg" },
  { brandId: "whu", titleEn: "Wuhan University", primaryRoute: "/library/school/WHU.svg" },
  { brandId: "cmb", titleEn: "China Merchants Bank", primaryRoute: "/library/pay/CMB.svg" },
  { brandId: "icbc", titleEn: "Industrial and Commercial Bank of China", primaryRoute: "/library/pay/ICBC.svg" },
  { brandId: "ccb", titleEn: "China Construction Bank", primaryRoute: "/library/pay/CCB.svg" },
  { brandId: "boc", titleEn: "Bank of China", primaryRoute: "/library/pay/BOC.svg" },
  { brandId: "comm", titleEn: "Bank of Communications", primaryRoute: "/library/pay/COMM.svg" },
  { brandId: "abc", titleEn: "Agricultural Bank of China", primaryRoute: "/library/pay/ABC.svg" },
  { brandId: "psbc", titleEn: "Postal Savings Bank of China", primaryRoute: "/library/pay/PSBC.svg" },
  { brandId: "drcb", titleEn: "Dongguan Rural Commercial Bank", primaryRoute: "/library/pay/DRCB.svg" },
  { brandId: "spdb", titleEn: "Shanghai Pudong Development Bank", primaryRoute: "/library/pay/SPDB.svg" },
  { brandId: "citic", titleEn: "China CITIC Bank", primaryRoute: "/library/pay/CITIC.svg" },
  { brandId: "bytedance", titleEn: "ByteDance", primaryRoute: "/library/company/bytedance.svg" },
  { brandId: "stategrid", titleEn: "State Grid", primaryRoute: "/library/company/stateGrid.svg" },
  { brandId: "chinalife", titleEn: "China Life", primaryRoute: "/library/company/chinaLife.svg" },
  { brandId: "antgroup", titleEn: "Ant Group", primaryRoute: "/library/company/AntGroup.svg" },
  { brandId: "xiaohongshu", titleEn: "RedNote / Xiaohongshu", primaryRoute: "/library/social/xiaoHongShu.svg" },
  { brandId: "qwen", titleEn: "Qwen", primaryRoute: "/library/aigc/Qwen.svg" },
  { brandId: "aliyun", titleEn: "Alibaba Cloud", primaryRoute: "/library/tools/aliyun.svg" },
  { brandId: "canva", titleEn: "Canva", primaryRoute: "/library/tools/Canva.svg" },
  { brandId: "youku", titleEn: "Youku", primaryRoute: "/library/tools/youku.svg",
    previewNote: "当前组合标文字为纯白色，在浅底色下可能看不清；切换到「深色背景」即可查看完整文字。" },
  { brandId: "mastergo", titleEn: "MasterGo", primaryRoute: "/library/tools/masterGo.svg" },
];

export const PILOT_BRAND_IDS: readonly string[] = PILOT_BRANDS.map((item) => item.brandId);

const PRIMARY_ROUTE_TO_BRAND_ID: ReadonlyMap<string, string> = new Map(
  PILOT_BRANDS.map((item) => [item.primaryRoute, item.brandId]),
);

export function getPilotDetailHref(route: StoredAssetFile): string | undefined {
  const candidates = typeof route === "string" ? [route] : [route.light];
  for (const candidate of candidates) {
    const brandId = PRIMARY_ROUTE_TO_BRAND_ID.get(candidate);
    if (brandId) return "/logo/" + brandId;
  }
  return undefined;
}
