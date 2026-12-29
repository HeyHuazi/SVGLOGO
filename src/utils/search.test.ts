/*
 * [INPUT]: 依赖 vitest、utils/search 纯函数、utils/pinyin 的 getPinyinForms、static/data/svgs.json 与 search-frozen-fixture.json 冻结样本
 * [OUTPUT]: 验证简称/英文搜索修复、冻结 90 查询命中率门禁、10 条边界场景全过、留出集非退化与排序确定性/拼音完整性
 * [POS]: utils 搜索核心的回归与冻结验收门禁；留出集仅作非退化校验，不在测试或实现中据此拟合别名
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { iSVG } from "../types/svg";
import { normalizeSearchKey, searchCatalog } from "./search";
import { getPinyinForms } from "./pinyin";
import fixture from "./search-frozen-fixture.json";

const catalog: iSVG[] = JSON.parse(
  readFileSync(join(process.cwd(), "static/data/svgs.json"), "utf8"),
);

function topTitle(query: string): string | undefined {
  return searchCatalog(catalog, query).results[0]?.title;
}

describe("searchCatalog regression fixes", () => {
  it("finds 上外、招行 and English acronyms as exact Top1", () => {
    expect(searchCatalog(catalog, "上外").results[0]?.brandId).toBe("sisu");
    expect(searchCatalog(catalog, "招行").results[0]?.brandId).toBe("cmb");
    expect(searchCatalog(catalog, "SISU").results[0]?.brandId).toBe("sisu");
    expect(searchCatalog(catalog, "ICBC").results[0]?.brandId).toBe("icbc");
    expect(searchCatalog(catalog, "上外").exactMatch).toBe(true);
  });

  it("normalizes dots/middle-dots/spaces and avoids Latin substring false hits", () => {
    expect(normalizeSearchKey("A·O·史密斯")).toBe(normalizeSearchKey("A.O.史密斯"));
    expect(normalizeSearchKey("AO史密斯")).toBe(normalizeSearchKey("A.O.史密斯"));
    expect(topTitle("AO史密斯")).toBe("A.O.史密斯");
    expect(topTitle("A·O·史密斯")).toBe("A.O.史密斯");
    // THU 不得因 github 含连续 thu 而命中 Github Copilot
    const thuRes = searchCatalog(catalog, "THU");
    expect(thuRes.results.some((r) => r.title === "Github Copilot")).toBe(false);
  });

  it("supports multi-token queries, exact-over-subbrand ranking and order invariance", () => {
    expect(topTitle("东莞 农商")).toBe("东莞农村商业银行");
    expect(topTitle("腾讯")).toBe("腾讯");
    expect(topTitle("千问")).toBeDefined();

    const shuffled = [...catalog].reverse();
    expect(searchCatalog(shuffled, "上外").results.slice(0, 5).map((r) => r.title)).toEqual(
      searchCatalog(catalog, "上外").results.slice(0, 5).map((r) => r.title),
    );
    expect(searchCatalog(shuffled, "腾讯").results.slice(0, 5).map((r) => r.title)).toEqual(
      searchCatalog(catalog, "腾讯").results.slice(0, 5).map((r) => r.title),
    );
  });
});

describe("frozen audit acceptance fixture", () => {
  it("passes at least 86/90 Top1 on the frozen 90 queries (plan threshold)", () => {
    const rows = fixture.frozen90;
    expect(rows).toHaveLength(90);
    let top1 = 0;
    let top10 = 0;
    for (const row of rows) {
      const o = searchCatalog(catalog, row.query);
      const idx = o.results.findIndex((r) => r.brandId === row.brandId || r.title === row.targetTitle);
      if (idx === 0) top1++;
      if (idx >= 0 && idx < 10) top10++;
    }
    expect(top1).toBeGreaterThanOrEqual(86);
    expect(top10).toBeGreaterThanOrEqual(top1);
  });

  it("passes all 10 frozen boundary scenarios E01-E10", () => {
    const t = topTitle;
    // E01
    const jd = searchCatalog(catalog, "京东"), jdz = searchCatalog(catalog, "京东主标");
    expect(!jd.exactMatch && Boolean(jd.notice)).toBe(true);
    expect(!jdz.exactMatch && (jdz.results.length === 0 || Boolean(jdz.notice))).toBe(true);
    // E02
    const tm = searchCatalog(catalog, "天猫"), tb = searchCatalog(catalog, "淘宝");
    expect(!tm.exactMatch && Boolean(tm.notice) && tb.results.length === 0).toBe(true);
    // E03
    expect([t("上海理工"), t("上海理工大学"), t("华东理工"), t("华理")]).toEqual([
      "上海理工大学", "上海理工大学", "华东理工大学", "华东理工大学",
    ]);
    // E04
    expect([t("哈工大"), t("哈工程"), t("哈尔滨工业大学"), t("哈尔滨工程大学")]).toEqual([
      "哈尔滨工业大学", "哈尔滨工程大学", "哈尔滨工业大学", "哈尔滨工程大学",
    ]);
    // E05
    expect(t("暨南大学")).toBe("暨南大学");
    expect(t("济南大学")).toBe("济南大学");
    expect(catalog.filter((x) => x.title === "济南大学")).toHaveLength(1);
    expect(t("JNU")).toBe("暨南大学");
    expect(t("ujn")).toBe("济南大学");
    // E06
    for (const q of ["A.O.史密斯", "AO史密斯", "A·O·史密斯", "史密斯"]) {
      const o = searchCatalog(catalog, q);
      expect(o.results[0]?.title).toBe("A.O.史密斯");
      expect(o.notes.join(" ")).toContain("黑版");
    }
    // E07
    for (const q of ["无锡农村商业银行", "无锡农商"]) {
      const o = searchCatalog(catalog, q);
      expect(o.results[0]?.title).toBe("无锡农村商业银行");
      expect(o.notes.join(" ")).toContain("官网");
    }
    // E08
    for (const q of ["深圳农村商业银行", "深圳农商"]) {
      const o = searchCatalog(catalog, q);
      expect(o.results[0]?.title).toBe("深圳农村商业银行");
      expect(o.notes.join(" ")).toContain("官网");
    }
    // E09
    expect(t("优酷")).toBe("优酷");
    expect(t("酷喵TV")).toBe("酷喵TV");
    // E10
    for (const q of ["星巴克", "米哈游", "火星大学", "特斯拉"]) {
      expect(searchCatalog(catalog, q).results).toHaveLength(0);
    }
  });

  it("never regresses the independent holdout below legacy baseline and keeps formal names 100%", () => {
    const hold = fixture.holdout30;
    expect(hold).toHaveLength(30);
    let top1 = 0, formalTop1 = 0, formalCount = 0;
    for (const h of hold) {
      const o = searchCatalog(catalog, h.query);
      if (o.results[0]?.title === h.targetTitle) top1++;
      if (h.query === h.targetTitle) {
        formalCount++;
        if (o.results[0]?.title === h.targetTitle) formalTop1++;
      }
    }
    expect(formalTop1).toBe(formalCount);
    expect(top1).toBeGreaterThanOrEqual(13);
  });
});

describe("pinyin generator completeness", () => {
  it("never embeds Han characters into full pinyin and covers phrase polyphones", () => {
    expect(getPinyinForms("文心").full).toBe("wenxin");
    expect(getPinyinForms("银行").full).toBe("yinhang");
    expect(getPinyinForms("银行").initials).toBe("yh");
    expect(getPinyinForms("重庆大学").full).toBe("chongqingdaxue");
    expect(getPinyinForms("音乐").full).toBe("yinyue");
    for (const item of catalog) {
      const { full } = getPinyinForms(item.title);
      expect(/[\u4e00-\u9fff]/.test(full), "full pinyin of " + item.title + " contains raw Han").toBe(false);
    }
  });
});
