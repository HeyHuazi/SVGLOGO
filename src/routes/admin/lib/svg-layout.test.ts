/*
 * [INPUT]: 依赖 svg-layout 纯函数（viewBox 解析、阈值分级、留白比例、结构扫描）与 node 测试环境
 * [OUTPUT]: 对外提供布局诊断纯函数的行为证明；node 无 DOM 环境下 diagnoseSvgLayout 降级为 notice
 * [POS]: routes/admin/lib 的诊断层测试，与 library.test.ts 共同守住入库前的只读诊断契约
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { describe, expect, it } from "vitest";
import {
  contentRatio,
  detectSvgStructure,
  layoutHint,
  layoutSeverity,
  paddingRatios,
  parseViewBox,
} from "./svg-layout";

describe("svg layout diagnostics", () => {
  it("parses viewBox attributes in quoted and unquoted forms", () => {
    expect(parseViewBox('<svg viewBox="0 0 24 24">')).toEqual({
      x: 0,
      y: 0,
      width: 24,
      height: 24,
    });
    expect(parseViewBox("<svg viewBox='10 20 100 50'>")).toEqual({
      x: 10,
      y: 20,
      width: 100,
      height: 50,
    });
    expect(parseViewBox('<svg viewBox="0 0 0 24">')).toBeUndefined();
    expect(parseViewBox('<svg viewBox="a b c d">')).toBeUndefined();
    expect(parseViewBox("<svg>")).toBeUndefined();
  });

  it("grades severity by content ratio thresholds", () => {
    expect(layoutSeverity(0.9)).toBe("none");
    expect(layoutSeverity(0.8)).toBe("none");
    expect(layoutSeverity(0.7)).toBe("notice");
    expect(layoutSeverity(0.6)).toBe("notice");
    expect(layoutSeverity(0.5)).toBe("warning");
  });

  it("computes per-side padding ratios against the viewBox", () => {
    const viewBox = { x: 0, y: 0, width: 100, height: 100 };
    const ratios = paddingRatios(viewBox, {
      x: 20,
      y: 10,
      width: 50,
      height: 60,
    });
    expect(ratios).toEqual({ top: 0.1, right: 0.3, bottom: 0.3, left: 0.2 });
    expect(contentRatio(viewBox, { x: 0, y: 0, width: 50, height: 60 })).toBe(
      0.3,
    );
  });

  it("detects full-canvas white rects as possible backgrounds", () => {
    const background =
      '<svg viewBox="0 0 24 24"><rect width="100%" height="100%" fill="#ffffff"/></svg>';
    expect(detectSvgStructure(background).possibleBackground).toBe(true);
    expect(
      detectSvgStructure(
        '<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" fill="white"/></svg>',
      ).possibleBackground,
    ).toBe(true);
    expect(
      detectSvgStructure(
        '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#333"/></svg>',
      ).possibleBackground,
    ).toBe(false);
  });

  it("flags masks and filters as complex structures", () => {
    expect(
      detectSvgStructure(
        '<svg viewBox="0 0 24 24"><mask id="m"><rect width="24" height="24"/></mask></svg>',
      ).complexStructure,
    ).toBe(true);
    expect(
      detectSvgStructure('<svg viewBox="0 0 24 24"><path d="M0 0"/></svg>')
        .complexStructure,
    ).toBe(false);
  });

  it("renders readable hints for each severity", () => {
    const viewBox = { x: 0, y: 0, width: 100, height: 100 };
    expect(
      layoutHint({
        viewBox,
        contentBounds: { x: 5, y: 5, width: 90, height: 90 },
        paddingRatio: { top: 0.05, right: 0.05, bottom: 0.05, left: 0.05 },
        severity: "none",
        possibleBackground: false,
        complexStructure: false,
      }),
    ).toEqual({ text: "内容占比 81%", tone: "neutral" });
    expect(
      layoutHint({
        viewBox,
        severity: "notice",
        possibleBackground: false,
        complexStructure: false,
      })?.tone,
    ).toBe("amber");
    expect(
      layoutHint({
        viewBox,
        severity: "notice",
        possibleBackground: true,
        complexStructure: false,
      })?.tone,
    ).toBe("amber");
    expect(layoutHint(undefined)).toBeUndefined();
  });
});
