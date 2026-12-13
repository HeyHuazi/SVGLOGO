/**
 * [INPUT]: 依赖共享 SVG 体积上限与 static/library 的文件大小
 * [OUTPUT]: 输出逐件限额例外和超限文件，超限时返回非零退出码
 * [POS]: prebuild 的静态资产体积门禁，持有已批准的库内文件限额
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import { readdir, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

import { SVG_SIZE_LIMIT_BYTES } from '../src/config/svg';

const LIBRARY_DIR = join(process.cwd(), 'static/library');

// 已批准保留的校徽原始矢量字节数。替换文件时仍按逐件限额检查。
const APPROVED_SIZE_LIMITS = new Map<string, number>([
  ['school/SHUTCM.svg', 1_420_951],
  ['school/SHUTCM_wordmark.svg', 2_848_889],
  ['school/SUFE.svg', 495_464],
  ['school/SUFE_wordmark.svg', 3_247_507],
]);

const kb = (bytes: number) => `${(bytes / 1024).toFixed(2)} KB`;

async function* walkSvgs(dir: string): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walkSvgs(path);
    else if (entry.name.endsWith('.svg')) yield path;
  }
}

async function main() {
  const oversized: { path: string; size: number; limit: number }[] = [];
  let total = 0;

  for await (const path of walkSvgs(LIBRARY_DIR)) {
    total++;
    const { size } = await stat(path);
    const asset = relative(LIBRARY_DIR, path).split(sep).join('/');
    const limit = APPROVED_SIZE_LIMITS.get(asset) ?? SVG_SIZE_LIMIT_BYTES;
    if (size > limit) oversized.push({ path: asset, size, limit });
    else if (size > SVG_SIZE_LIMIT_BYTES) {
      console.log(`ℹ️  体积例外 ${asset} — ${size} / ${limit} B`);
    }
  }

  console.log(`🔎 已检查 ${total} 个 SVG，尺寸上限 ${kb(SVG_SIZE_LIMIT_BYTES)}`);

  if (oversized.length === 0) {
    console.log('✅ 所有文件均在限制内');
    return;
  }

  console.error(`❌ ${oversized.length} 个文件超限:`);
  for (const { path, size, limit } of oversized) {
    console.error(`- 📄 ${path} — ${size} / ${limit} B`);
  }
  process.exit(1);
}

main();
