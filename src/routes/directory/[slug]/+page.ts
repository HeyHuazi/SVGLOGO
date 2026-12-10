/*
 * [INPUT]: 依赖路由 slug 与生成 categories 索引
 * [OUTPUT]: 对外将旧目录 URL 301 重定向到首页分类筛选，非法 slug 返回 404
 * [POS]: routes/directory/[slug] 的兼容层，把历史外链收敛到 /?category=
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { error, redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { categories } from '@/data/categories';

export const load = (({ params }) => {
  const category = categories.find((item) => item.slug === params.slug);
  if (!category) throw error(404, 'Not found');
  throw redirect(301, `/?category=${encodeURIComponent(category.name)}`);
}) satisfies PageLoad;
