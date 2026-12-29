/*
 * [INPUT]: 依赖 vitest、config/pilot-brands 与 static/data/svgs.json 当前索引、_meta.yaml 真相源
 * [OUTPUT]: 验证试点清单与 YAML brandId 一致且 getPilotDetailHref 只给试点路由返回详情链接、其余返回 undefined
 * [POS]: config 详情页试点映射的防漂移测试，连接首页卡片入口与详情路由
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as YAML from "yaml";
import { describe, expect, it } from "vitest";
import { getPilotDetailHref, PILOT_BRANDS, PILOT_BRAND_IDS } from "./pilot-brands";

describe("pilot brand client config", () => {
  it("maps each configured primaryRoute to the exact YAML item owning that brandId", () => {
    expect(PILOT_BRANDS).toHaveLength(30);
    expect(PILOT_BRAND_IDS).toHaveLength(30);
    for (const pilot of PILOT_BRANDS) {
      const folder = pilot.primaryRoute.split("/")[2];
      const file = pilot.primaryRoute.split("/").pop()!;
      const metaPath = join(process.cwd(), "static/library", folder, "_meta.yaml");
      expect(existsSync(metaPath)).toBe(true);
      const meta = YAML.parse(readFileSync(metaPath, "utf8")) as { items: Array<{ id?: string; file: string }> };
      const found = meta.items.filter((item) => item.file === file);
      expect(found).toHaveLength(1);
      expect(found[0].id).toBe(pilot.brandId);
      expect(getPilotDetailHref(pilot.primaryRoute)).toBe("/logo/" + pilot.brandId);
    }
  });

  it("returns undefined for non-pilot routes", () => {
    expect(getPilotDetailHref("/library/company/JDT.svg")).toBeUndefined();
    expect(getPilotDetailHref("/library/consumerBrands/JDMall.svg")).toBeUndefined();
  });
});
