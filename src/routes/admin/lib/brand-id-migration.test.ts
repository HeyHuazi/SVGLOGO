/*
 * [INPUT]: 依赖 vitest 与 scripts/migrate-brand-ids 导出的纯函数 applyBrandIdMigrations、assertUniqueBrandIds
 * [OUTPUT]: 验证同分类同名条目分配互不相同的稳定 id、已有 id 保留、输入不变、重跑幂等与重复 id 自检拦截
 * [POS]: admin/lib 的品牌 id 迁移单元测试，防回归 idByTitle 写回覆盖导致同名条目共享同一 id 的缺陷
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { describe, expect, it } from "vitest";
import {
  applyBrandIdMigrations,
  assertUniqueBrandIds,
  type MetaFile,
} from "../../../../scripts/migrate-brand-ids";

describe("applyBrandIdMigrations", () => {
  it("assigns distinct ids to same-title items in one file without mutating input", () => {
    const source = new Map<string, MetaFile>([
      [
        "static/library/school/_meta.yaml",
        {
          items: [
            { title: "济南大学", file: "JiNanDaXue.svg" },
            { title: "济南大学", file: "UJN.svg" },
          ],
        },
      ],
      [
        "static/library/weather/_meta.yaml",
        {
          items: [
            { title: "森林火险_橙", file: "wildFire_orange.svg" },
            { title: "森林火险_橙", file: "wildFire_orange.svg" },
            { title: "森林火险_橙", file: "wildFire_orange.svg" },
          ],
        },
      ],
    ]);

    const { metas, assignments } = applyBrandIdMigrations(source);
    expect(assignments).toHaveLength(5);
    assertUniqueBrandIds(metas.values());

    const schoolIds = metas.get("static/library/school/_meta.yaml")!.items.map((i) => i.id);
    expect(new Set(schoolIds).size).toBe(2);
    const weatherIds = metas.get("static/library/weather/_meta.yaml")!.items.map((i) => i.id);
    expect(new Set(weatherIds).size).toBe(3);

    expect(source.get("static/library/school/_meta.yaml")!.items[0].id).toBeUndefined();

    const again = applyBrandIdMigrations(metas);
    expect(again.assignments).toHaveLength(0);
  });

  it("keeps existing ids and never assigns them to new items", () => {
    const source = new Map<string, MetaFile>([
      [
        "a/_meta.yaml",
        {
          items: [
            { id: "openai", title: "已有", file: "Existing.svg" },
            { title: "新条目", file: "Existing.svg" },
          ],
        },
      ],
    ]);
    const { metas } = applyBrandIdMigrations(source);
    const ids = metas.get("a/_meta.yaml")!.items.map((i) => i.id);
    expect(ids[0]).toBe("openai");
    expect(ids[1]).not.toBe("openai");
    assertUniqueBrandIds(metas.values());
  });

  it("assertUniqueBrandIds rejects duplicate ids", () => {
    expect(() =>
      assertUniqueBrandIds([
        { items: [{ id: "dup", title: "A", file: "A.svg" }, { id: "DUP", title: "B", file: "B.svg" }] },
      ]),
    ).toThrow("品牌 id 重复");
  });
});
