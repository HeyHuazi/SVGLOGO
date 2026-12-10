/*
 * [INPUT]: 依赖 getSvgContent 与浏览器 Canvas/Blob/URL API，按需动态加载 jszip
 * [OUTPUT]: 对外提供 svgToPngBlob、triggerDownload 与 downloadZip，统一复制与下载导出管线
 * [POS]: utils 的 SVG/PNG/ZIP 导出中枢，消除 copySvg 与 downloadSvg 重复画布转换并剥离首屏 jszip/downloadjs 依赖
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import { getSvgContent } from "./getSvgContent";

function aspectRatio(svgText: string, img: HTMLImageElement): number {
  try {
    const svg = new DOMParser().parseFromString(svgText, "image/svg+xml").querySelector("svg");
    const vb = svg?.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
    if (vb && vb.length === 4 && vb[2] > 0 && vb[3] > 0) return vb[2] / vb[3];
    const w = Number.parseFloat(svg?.getAttribute("width") || "");
    const h = Number.parseFloat(svg?.getAttribute("height") || "");
    if (w > 0 && h > 0) return w / h;
  } catch {}
  return img.naturalWidth > 0 && img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
}

export async function svgToPngBlob(url: string, opts: { width: number; height?: number }): Promise<Blob> {
  const svgText = await getSvgContent(url);
  const objectUrl = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("SVG 图片加载失败"));
      el.src = objectUrl;
    });
    const ratio = aspectRatio(svgText, img);
    const canvas = document.createElement("canvas");
    const width = opts.width;
    const height = opts.height ?? Math.max(1, Math.round(width / ratio));
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("Canvas 不可用");
    ctx.clearRect(0, 0, width, height);
    if (opts.height) {
      const drawW = width / height > ratio ? height * ratio : width;
      const drawH = width / height > ratio ? height : width / ratio;
      ctx.drawImage(img, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
    } else {
      ctx.drawImage(img, 0, 0, width, height);
    }
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG 转换失败"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadZip(
  entries: Array<{ filename: string; url: string }>,
  format: "svg" | "png",
  zipName: string,
) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const item of entries) {
    zip.file(
      `${item.filename}.${format}`,
      format === "svg" ? await getSvgContent(item.url) : await svgToPngBlob(item.url, { width: 512 }),
    );
  }
  triggerDownload(await zip.generateAsync({ type: "blob" }), zipName);
}
