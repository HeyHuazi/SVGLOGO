/*
 * [INPUT]: 依赖 vitest、server/pilot-brands、library-index 编译器、config/pilot-brands 与详情路由 load 函数
 * [OUTPUT]: 验证 30 个试点详情 DTO 唯一且文件存在、隐私字段隔离、非试点返回 null/404 与 sitemap 仅含 30 个试点详情页
 * [POS]: server 试点详情页的契约测试，保护隐私白名单与预渲染参数边界
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveStoredAsset } from "../types/assets";
import { PILOT_BRANDS, PILOT_BRAND_IDS } from "../config/pilot-brands";
import { buildLibraryIndex } from "./library-index";
import { getPilotBrandDetail, listPilotBrandDetails } from "./pilot-brands";
import { load as pageLoad } from "../routes/logo/[brandId]/+page.server";

describe("pilot brand detail server model", () => {
  it("resolves exactly 30 pilot brands with existing local SVG files and URL-safe slugs", async () => {
    const details = await listPilotBrandDetails();
    expect(details.map((d) => d.brandId)).toEqual([...PILOT_BRAND_IDS]);
    expect(PILOT_BRANDS).toHaveLength(30);

    for (const d of details) {
      expect(d.brandId).toMatch(/^[a-z0-9][a-z0-9-]*$/);
      expect(d.title).toBeTruthy();
      expect(d.titleEn).toBeTruthy();
      expect(d.category).toBeTruthy();
      const primaryRel = resolveStoredAsset(d.primary, "light").replace(/^\/library\//, "");
      expect(d.primary).toBeTruthy();
      expect(existsSync(join(process.cwd(), "static/library", primaryRel))).toBe(true);
      const wordmarkRel = d.wordmark ? resolveStoredAsset(d.wordmark, "light") : undefined;
      if (wordmarkRel) {
        expect(existsSync(join(process.cwd(), "static/library", wordmarkRel.replace(/^\/library\//, "")))).toBe(true);
      }
    }
  });

  it("whitelists public fields and never exposes submitter or contributor data", async () => {
    const details = await listPilotBrandDetails();
    for (const d of details) {
      const serialized = JSON.stringify(d);
      expect(serialized).not.toContain("submitter");
      expect(serialized).not.toContain("contributor");
      expect(serialized).not.toContain("Gabriel");
      const keys = Object.keys(d);
      expect(keys.every((k) =>
        ["brandId", "title", "titleEn", "category", "primary", "wordmark", "url", "note", "addedAt", "previewNote"].includes(k),
      )).toBe(true);
    }
    expect(await getPilotBrandDetail("iqiyi")).toBeNull();
  });

  it("page load returns 404 for non-pilot and 200-compatible DTO for pilot", async () => {
    const ok = await pageLoad({ params: { brandId: "sisu" } } as Parameters<typeof pageLoad>[0]);
    expect(ok).toBeDefined();
    if (ok) {
      expect(ok.detail.brandId).toBe("sisu");
      expect(ok.pilots).toHaveLength(30);
    }
    await expect(
      pageLoad({ params: { brandId: "not-a-pilot" } } as Parameters<typeof pageLoad>[0]),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("sitemap contains homepage, about and only the 30 pilot detail URLs", async () => {
    const build = await buildLibraryIndex();
    const matches = build.sitemapSource.match(/<loc>https:\/\/svglogo\.top\/logo\/[^<]+<\/loc>/g) ?? [];
    expect(matches).toHaveLength(30);
    for (const id of PILOT_BRAND_IDS) {
      expect(build.sitemapSource).toContain("<loc>https://svglogo.top/logo/" + id + "</loc>");
    }
    expect(build.sitemapSource).toContain("<loc>https://svglogo.top/</loc>");
    expect(build.sitemapSource).toContain("<loc>https://svglogo.top/about</loc>");
  });
});
