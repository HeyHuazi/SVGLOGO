/**
 * [INPUT]: 依赖 vitest、static/data/svgs.json 全量索引、src/data/svgs 首屏切片、vite.config.ts 与 src/routes/+layout.svelte 源码
 * [OUTPUT]: 对外提供 SVG 数据索引一致性、隐私字段不泄漏测试与公开环境变量注入门禁
 * [POS]: 测试入口，验证生成数据契约与 PUBLIC_ 前缀变量在客户端可读的构建前提
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { initialSvgs, totalSvgCount } from './data/svgs';
import type { iSVG } from './types/svg';

const svgs: iSVG[] = JSON.parse(readFileSync(resolve('static/data/svgs.json'), 'utf8'));
const categories = new Set(
  svgs.flatMap((svg) => (Array.isArray(svg.category) ? svg.category : [svg.category]))
);

describe('SVG data index', () => {
  it('contains generated logo entries', () => {
    expect(svgs.length).toBeGreaterThan(0);
    expect(svgs.length).toBe(totalSvgCount);
    expect(initialSvgs.length).toBe(Math.min(20, svgs.length));
  });

  it('keeps the minimum page rendering contract', () => {
    for (const svg of svgs) {
      expect(svg.title).toBeTruthy();
      expect(svg.category).toBeTruthy();
      expect(svg.route).toBeTruthy();
      if (svg.url) expect(() => new URL(svg.url!)).not.toThrow();
    }
  });

  it('never leaks internal submitter or contributor fields in public index', () => {
    const raw = JSON.stringify(svgs);
    expect(raw).not.toContain('"submitter"');
    expect(raw).not.toContain('"contributor"');
    expect(raw).not.toContain('Gabriel');
    for (const svg of svgs) {
      expect(svg).not.toHaveProperty('submitter');
    }
  });

  it('contains current Chinese category groups', () => {
    expect(categories.has('企业组织')).toBe(true);
    expect(categories.has('气象预警')).toBe(true);
    expect(categories.has('AI产品')).toBe(true);
  });
});

describe('public env injection', () => {
  it('exposes SvelteKit publicPrefix to the client through Vite envPrefix', () => {
    const viteConfig = readFileSync(resolve('vite.config.ts'), 'utf8');
    const prefix = viteConfig.match(/envPrefix:\s*'([^']+)'/)?.[1];
    expect(prefix).toBe('PUBLIC_');
  });

  it('guards the 51LA loader on the same public variable', () => {
    const layout = readFileSync(resolve('src/routes/+layout.svelte'), 'utf8');
    expect(layout).toContain('import.meta.env.PUBLIC_51LA_ID');
    expect(layout).toContain('https://sdk.51.la/js-sdk-pro.min.js');
    expect(layout).toMatch(/if \(!id\) return;/);
  });
});
