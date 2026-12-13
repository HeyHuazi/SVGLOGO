/*
 * [INPUT]: 依赖 SVG 根画布与本机 chrome-headless-shell 的透明截图
 * [OUTPUT]: 预览或改写 SVG 根画布属性，列出目录中跳过的 SVG
 * [POS]: assets wordmark 的测量与改写实现，接收仓库字标及显式传入的 SVG
 * 固定 2048 像素渲染宽度，使采样可复现。alpha ≥ 8 排除极淡滤镜光晕。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { execFile } from "node:child_process";
import { constants } from "node:fs";
import {
  access,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { basename, delimiter, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify, parseArgs } from "node:util";
import { inflateSync } from "node:zlib";

const PAD = 0.04;
const TIGHT = 88;
const RENDER_WIDTH = 2048;
// Figma 的 3% 阴影效果在 8 位 alpha 中峰值为 255 × 0.03 = 7.65。
// 从 alpha 8 起计入包围盒，忽略不透明度 ≤ 3% 的滤镜光晕。
const MIN_ALPHA = 8;
const EDGE_TOLERANCE_PIXELS = 3;
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const exec = promisify(execFile);
const rootTag =
  /^(?:\s+|<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE(?:"[^"]*"|'[^']*'|\[[\s\S]*?\]|[^>"'[])*>)*(<svg(?=\s|\/?>)(?:"[^"]*"|'[^']*'|[^>"'])*>)/;
const attribute = /(\s+)([^\s=]+)(\s*=\s*)(["'])([\s\S]*?)\4/g;
const pixelLength = /^(\+?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?:px)?$/i;

type Box = [number, number, number, number];
interface Renderer {
  measure(path: string, width: number, height: number): Promise<Box>;
}

async function findChrome(): Promise<string> {
  const candidates = (process.env.PATH ?? "")
    .split(delimiter)
    .filter(Boolean)
    .map((dir) => join(dir, "chrome-headless-shell"));
  const cache =
    process.env.PLAYWRIGHT_BROWSERS_PATH ||
    join(
      homedir(),
      process.platform === "darwin" ? "Library/Caches" : ".cache",
      "ms-playwright",
    );
  const builds = await readdir(cache).catch(() => []);
  for (const build of builds
    .filter((name) => name.startsWith("chromium_headless_shell-"))
    .sort(
      (a, b) => Number(b.split("-").at(-1)) - Number(a.split("-").at(-1)),
    )) {
    for (const folder of await readdir(join(cache, build))) {
      if (folder.startsWith("chrome-headless-shell-")) {
        candidates.push(join(cache, build, folder, "chrome-headless-shell"));
      }
    }
  }
  for (const candidate of candidates) {
    if (
      await access(candidate, constants.X_OK).then(
        () => true,
        () => false,
      )
    )
      return candidate;
  }
  throw new Error(
    "未找到 chrome-headless-shell。运行 pnpm dlx playwright install chromium，或将二进制加入 PATH。",
  );
}

// Chromium 用 RGB 保存不透明截图，用 RGBA 保存含透明像素的截图。
function alphaBounds(png: Buffer, width: number, height: number): Box {
  if (
    png.readUInt32BE(16) !== width ||
    png.readUInt32BE(20) !== height ||
    png[24] !== 8 ||
    (png[25] !== 2 && png[25] !== 6) ||
    png[28] !== 0
  ) {
    throw new Error("Chromium 截图尺寸或 PNG 格式不符");
  }
  if (png[25] === 2) return [0, 0, width, height];
  const chunks: Buffer[] = [];
  for (let offset = 8; offset + 12 <= png.length; ) {
    const length = png.readUInt32BE(offset);
    const type = png.toString("ascii", offset + 4, offset + 8);
    if (type === "IDAT")
      chunks.push(png.subarray(offset + 8, offset + 8 + length));
    offset += length + 12;
  }
  const stride = width * 4;
  const data = inflateSync(Buffer.concat(chunks), {
    maxOutputLength: (stride + 1) * height,
  });
  let previous = new Uint8Array(stride);
  let row = new Uint8Array(stride);
  let left = width,
    top = height,
    right = 0,
    bottom = 0;
  for (let y = 0; y < height; y++) {
    const offset = y * (stride + 1);
    const filter = data[offset];
    for (let i = 0; i < stride; i++) {
      const a = i >= 4 ? row[i - 4] : 0;
      const b = previous[i];
      const c = i >= 4 ? previous[i - 4] : 0;
      let predictor = 0;
      switch (filter) {
        case 0:
          break;
        case 1:
          predictor = a;
          break;
        case 2:
          predictor = b;
          break;
        case 3:
          predictor = (a + b) >> 1;
          break;
        case 4: {
          const pa = Math.abs(b - c),
            pb = Math.abs(a - c),
            pc = Math.abs(a + b - 2 * c);
          predictor = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          break;
        }
        default:
          throw new Error("Chromium 截图使用未知 PNG 滤波器");
      }
      row[i] = data[offset + 1 + i] + predictor;
    }
    for (let x = 0; x < width; x++) {
      if (row[x * 4 + 3] < MIN_ALPHA) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = y + 1;
    }
    [previous, row] = [row, previous];
  }
  if (right === 0) throw new Error("SVG 渲染内容为空");
  return [left, top, right, bottom];
}

function chromeRenderer(binary: string): Renderer {
  return {
    async measure(path, width, height) {
      const temp = await mkdtemp(join(tmpdir(), "svglogo-render-"));
      try {
        const html = join(temp, "render.html");
        const png = join(temp, "render.png");
        const url = pathToFileURL(path)
          .href.replaceAll("&", "&amp;")
          .replaceAll('"', "&quot;");
        await writeFile(
          html,
          '<html><body style="margin:0;background:transparent">' +
            `<img src="${url}" style="width:${width}px;height:${height}px;display:block"></body></html>`,
        );
        await exec(
          binary,
          [
            "--headless",
            "--disable-gpu",
            "--hide-scrollbars",
            "--default-background-color=00000000",
            "--force-device-scale-factor=1",
            `--user-data-dir=${join(temp, "profile")}`,
            `--window-size=${width},${height}`,
            `--screenshot=${png}`,
            pathToFileURL(html).href,
          ],
          { timeout: 120_000 },
        );
        return alphaBounds(await readFile(png), width, height);
      } finally {
        await rm(temp, { recursive: true, force: true });
      }
    },
  };
}

function readCanvas(tag: string) {
  const attrs = new Map(
    Array.from(tag.matchAll(attribute), (match) => [match[2], match[5]]),
  );
  const viewBox = attrs
    .get("viewBox")
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  const length = (key: string) =>
    Number(pixelLength.exec(attrs.get(key) ?? "")?.[1]);
  const box = viewBox ?? [0, 0, length("width"), length("height")];
  if (
    box.length !== 4 ||
    !box.every(Number.isFinite) ||
    box[2] <= 0 ||
    box[3] <= 0
  ) {
    throw new Error("SVG 根标签需要有效 viewBox 或正数 width/height");
  }
  return { box: box as Box, attrs };
}

function rewriteRoot(
  tag: string,
  attrs: Map<string, string>,
  viewBox: string,
  resize: boolean,
): string {
  const [, , width, height] = viewBox.split(" ");
  const updates = new Map([["viewBox", viewBox]]);
  if (resize) {
    updates.set("width", width);
    updates.set("height", height);
  }
  const replaced = tag.replace(
    attribute,
    (original, space, name, equals, quote) =>
      updates.has(name)
        ? `${space}${name}${equals}${quote}${updates.get(name)}${quote}`
        : original,
  );
  const added = [...updates]
    .filter(([name]) => !attrs.has(name))
    .map(([name, value]) => ` ${name}="${value}"`)
    .join("");
  return replaced.replace(/^<svg/, `<svg${added}`);
}

function formatCoordinate(value: number): string {
  // 三位小数的精确二进制中点是奇数 / 16。与 Python 基线一样取偶。
  const sixteenths = Math.abs(value * 16);
  const mills = Math.trunc(value * 1000);
  if (sixteenths % 2 === 1 && mills % 2 === 0) {
    return (mills / 1000).toFixed(3);
  }
  return value.toFixed(3);
}

async function normalize(path: string, renderer: Renderer, width: number) {
  const original = utf8.decode(await readFile(path));
  const match = rootTag.exec(original);
  if (!match) throw new Error("找不到 SVG 根标签");
  const [prefix, tag] = match;
  const {
    box: [x, y, w, h],
    attrs,
  } = readCanvas(tag);
  const height = Math.max(1, Math.round((width * h) / w));
  const [left, top, right, bottom] = await renderer.measure(
    path,
    width,
    height,
  );
  const sx = w / width,
    sy = h / height;
  const tx = x + left * sx,
    ty = y + top * sy;
  const tw = (right - left) * sx,
    th = (bottom - top) * sy;
  const fill = (100 * tw * th) / (w * h);

  const nx = Math.max(x, tx - tw * PAD);
  const ny = Math.max(y, ty - th * PAD);
  const nw = Math.min(x + w, tx + tw + tw * PAD) - nx;
  const nh = Math.min(y + h, ty + th + th * PAD) - ny;
  // 裁边后重新栅格化会改变抗锯齿像素。三像素内的余量视为已收紧。
  const stable =
    nx - x <= EDGE_TOLERANCE_PIXELS * sx &&
    ny - y <= EDGE_TOLERANCE_PIXELS * sy &&
    x + w - (nx + nw) <= EDGE_TOLERANCE_PIXELS * sx &&
    y + h - (ny + nh) <= EDGE_TOLERANCE_PIXELS * sy;
  const resize = fill < TIGHT && !stable;
  const current = attrs.get("viewBox") ?? `${x} ${y} ${w} ${h}`;
  const viewBox = resize
    ? [nx, ny, nw, nh].map(formatCoordinate).join(" ")
    : current;
  const updated = rewriteRoot(tag, attrs, viewBox, resize);
  const index = prefix.length - tag.length;
  const output =
    original.slice(0, index) + updated + original.slice(index + tag.length);
  return { original, output, current, viewBox, fill };
}

async function* walkSvgs(dir: string): AsyncGenerator<string> {
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, item.name);
    if (item.isDirectory()) yield* walkSvgs(path);
    else if (item.isFile() && /\.svg$/i.test(item.name)) yield path;
  }
}

export async function normalizeWordmarks(
  args: string[],
  library: string,
): Promise<number> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { write: { type: "boolean" } },
  });
  const files = new Set<string>();
  const skipped = new Set<string>();
  for (const input of positionals.length ? positionals : [library]) {
    const path = resolve(input);
    const metadata = await stat(path);
    if (metadata.isDirectory()) {
      for await (const file of walkSvgs(path)) {
        const matchesWordmark = /[_-]wordmark\.svg$/i.test(basename(file));
        (matchesWordmark ? files : skipped).add(file);
      }
    } else if (metadata.isFile() && /\.svg$/i.test(path)) {
      files.add(path);
    } else throw new Error(`需要 SVG 文件或目录：${path}`);
  }

  for (const file of files) skipped.delete(file);
  if (skipped.size) {
    console.warn(
      `⚠️ 跳过 ${skipped.size} 个非 wordmark SVG：${[...skipped].sort().join("、")}`,
    );
  }

  const renderer = files.size ? chromeRenderer(await findChrome()) : undefined;
  let changed = 0;
  const plans: Array<{ path: string; output: string; original: string }> = [];
  for (const path of [...files].sort()) {
    try {
      const result = await normalize(path, renderer!, RENDER_WIDTH);
      if (result.original !== result.output) {
        changed++;
        plans.push({ path, ...result });
      }
      process.stdout.write(
        `${path}: ${result.current} → ${result.viewBox} (${result.fill.toFixed(1)}%)\n`,
      );
    } catch (error) {
      throw new Error(`${path}: ${(error as Error).message}`, { cause: error });
    }
  }
  if (values.write) {
    for (const { path, output, original } of plans) {
      const temp = await mkdtemp(join(path, "..", ".wordmark-"));
      try {
        const target = join(temp, "asset.svg");
        await writeFile(target, output, {
          mode: (await stat(path)).mode & 0o777,
        });
        if ((await readFile(path, "utf8")) !== original)
          throw new Error(`文件在测量后已变更：${path}`);
        await rename(target, path);
      } finally {
        await rm(temp, { recursive: true, force: true });
      }
    }
  }
  process.stdout.write(
    `${values.write ? "写入" : "dry-run，待改"} ${changed} / ${files.size} 件\n`,
  );
  return 0;
}
