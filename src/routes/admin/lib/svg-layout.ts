/*
 * [INPUT]: 依赖浏览器 DOMParser/SVGGraphicsElement 的几何采集能力与原始 SVG 字符串
 * [OUTPUT]: 对外提供 SvgLayoutDiagnostic 只读诊断、diagnoseSvgLayout 采集器、layoutSeverity/paddingRatios/detectSvgStructure 纯函数与 layoutHint 展示辅助
 * [POS]: routes/admin/lib 的只读布局诊断层，被 DraftCard 预览消费；不修改文件内容，不参与安全校验与入库决策
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

export interface SvgViewBox { x: number; y: number; width: number; height: number }
export interface SvgRect { x: number; y: number; width: number; height: number }
export interface SvgLayoutDiagnostic {
  viewBox: SvgViewBox;
  contentBounds?: SvgRect;
  paddingRatio?: { top: number; right: number; bottom: number; left: number };
  severity: "none" | "notice" | "warning";
  possibleBackground: boolean;
  complexStructure: boolean;
}
export interface SvgStructureScan { possibleBackground: boolean; complexStructure: boolean }

const SHAPE_SELECTOR = "path,rect,circle,ellipse,line,polyline,polygon,text,image,use";
const WHITE_FILLS = new Set(["white", "#fff", "#ffffff", "rgb(255,255,255)", "rgb(255, 255, 255)"]);
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, "i"))?.[1];

export function parseViewBox(svg: string): SvgViewBox | undefined {
  const raw = /<svg\b[^>]*>/i.exec(svg)?.[0]?.match(/\bviewBox=["']([^"']+)["']/i)?.[1];
  const v = raw?.trim().split(/[\s,]+/).map(Number);
  return v && v.length === 4 && v.every(Number.isFinite) && v[2] > 0 && v[3] > 0 ? { x: v[0], y: v[1], width: v[2], height: v[3] } : undefined;
}

export const layoutSeverity = (ratio: number) => (ratio >= 0.8 ? ("none" as const) : ratio >= 0.6 ? ("notice" as const) : ("warning" as const));

export function paddingRatios(vb: SvgViewBox, b: SvgRect) {
  const w = Math.max(vb.width, 0) || 1;
  const h = Math.max(vb.height, 0) || 1;
  const clamp = (n: number) => Math.min(Math.max(n, 0), 1);
  return {
    top: clamp((b.y - vb.y) / h),
    right: clamp((vb.x + vb.width - (b.x + b.width)) / w),
    bottom: clamp((vb.y + vb.height - (b.y + b.height)) / h),
    left: clamp((b.x - vb.x) / w),
  };
}

export const contentRatio = (vb: SvgViewBox, b: SvgRect) => (vb.width * vb.height <= 0 ? 1 : Math.min((b.width * b.height) / (vb.width * vb.height), 1));

function coversCanvas(tag: string, vb: SvgViewBox) {
  const x = Number.parseFloat(attr(tag, "x") ?? "0") || 0;
  const y = Number.parseFloat(attr(tag, "y") ?? "0") || 0;
  const wAttr = attr(tag, "width");
  const hAttr = attr(tag, "height");
  const w = wAttr === "100%" ? vb.width : Number.parseFloat(wAttr ?? "0");
  const h = hAttr === "100%" ? vb.height : Number.parseFloat(hAttr ?? "0");
  return Number.isFinite(w) && Number.isFinite(h) && x <= vb.x + vb.width * 0.08 && y <= vb.y + vb.height * 0.08 && x + w >= vb.x + vb.width * 0.92 && y + h >= vb.y + vb.height * 0.92;
}

export function detectSvgStructure(svg: string): SvgStructureScan {
  const vb = parseViewBox(svg);
  const rects = svg.match(/<rect\b[^>]*>/gi) ?? [];
  return {
    possibleBackground: Boolean(vb) && rects.some((t) => WHITE_FILLS.has((attr(t, "fill") ?? "black").trim().toLowerCase()) && coversCanvas(t, vb!)),
    complexStructure: /<(mask|filter|pattern|clipPath)\b/i.test(svg),
  };
}

function collectContentBounds(svg: SVGSVGElement, vb: SvgViewBox): SvgRect | undefined {
  const vw = 400;
  const vh = (vw * vb.height) / vb.width;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, found = false;

  for (const node of svg.querySelectorAll(SHAPE_SELECTOR)) {
    const el = node as unknown as SVGGraphicsElement;
    let box: DOMRect;
    try { box = el.getBBox(); } catch { continue; }
    const ctm = el.getCTM();
    if (!ctm || ![box.x, box.y, box.width, box.height].every(Number.isFinite)) continue;
    const grow = (el.getAttribute("stroke") ?? "").trim().toLowerCase() === "none" ? 0 : (Number.parseFloat(el.getAttribute("stroke-width") ?? "0") || 0) / 2;
    for (const [cx, cy] of [[box.x - grow, box.y - grow], [box.x + box.width + grow, box.y - grow], [box.x - grow, box.y + box.height + grow], [box.x + box.width + grow, box.y + box.height + grow]]) {
      const p = new DOMPoint(cx, cy).matrixTransform(ctm);
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      const ux = vb.x + (p.x / vw) * vb.width;
      const uy = vb.y + (p.y / vh) * vb.height;
      minX = Math.min(minX, ux); minY = Math.min(minY, uy); maxX = Math.max(maxX, ux); maxY = Math.max(maxY, uy);
      found = true;
    }
  }
  return found ? { x: minX, y: minY, width: maxX - minX, height: maxY - minY } : undefined;
}

function finish(vb: SvgViewBox, bounds: SvgRect | undefined, s: SvgStructureScan): SvgLayoutDiagnostic {
  if (!bounds) return { viewBox: vb, severity: s.complexStructure ? "warning" : "notice", ...s };
  return { viewBox: vb, contentBounds: bounds, paddingRatio: paddingRatios(vb, bounds), severity: layoutSeverity(contentRatio(vb, bounds)), ...s };
}

export async function diagnoseSvgLayout(file: File): Promise<SvgLayoutDiagnostic> {
  const svg = await file.text();
  const structure = detectSvgStructure(svg);
  const vb = parseViewBox(svg);
  if (!vb) return { viewBox: { x: 0, y: 0, width: 0, height: 0 }, severity: "notice", ...structure };
  if (typeof document === "undefined" || typeof DOMParser === "undefined") return finish(vb, undefined, structure);

  const root = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
  if (!root || root.nodeName !== "svg" || root.querySelector("parsererror")) return finish(vb, undefined, structure);

  const el = root as unknown as SVGSVGElement;
  el.setAttribute("width", "400");
  el.setAttribute("height", String((400 * vb.height) / vb.width));
  el.removeAttribute("style");
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none";
  host.appendChild(el);
  document.body.appendChild(host);
  try { return finish(vb, collectContentBounds(el, vb), structure); }
  finally { host.remove(); }
}

export function layoutHint(d: SvgLayoutDiagnostic | null | undefined) {
  if (!d) return undefined;
  if (d.possibleBackground) return { text: "疑似白色背景，默认保留，请确认", tone: "amber" };
  if (!d.contentBounds) return { text: d.complexStructure ? "结构复杂，无法可靠计算边界，请人工检查" : "内容边界无法计算，请人工检查", tone: "amber" };
  const pct = `${Math.round(contentRatio(d.viewBox, d.contentBounds) * 100)}%`;
  if (d.severity === "warning") return { text: `内容占比 ${pct} · 留白过多，建议检查`, tone: "red" };
  if (d.severity === "notice") return { text: `内容占比 ${pct} · 留白偏多`, tone: "amber" };
  return { text: `内容占比 ${pct}`, tone: "neutral" };
}
