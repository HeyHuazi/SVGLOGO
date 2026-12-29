/*
 * [INPUT]: 依赖 types/categories 的分类联合类型与 types/assets 的共享资源契约
 * [OUTPUT]: 对外提供兼容别名 ThemeOptions 与 iSVG，描述主 Logo、wordmark 和可选官网
 * [POS]: types 的 SVG 数据契约，被生成索引、页面和操作组件共同消费，主题完整性由共享资产模型保证
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import type { StoredAssetFile, StoredThemeFile } from "./assets";
import type { tCategory } from "./categories";

type CategoryPair = [tCategory, tCategory];
type CategoryTriple = [tCategory, tCategory, tCategory];

export type ThemeOptions = StoredThemeFile;

export interface iSVG {
  id?: number;
  /** 对应 _meta.yaml 的稳定 id（公开索引可选导出） */
  brandId?: string;
  title: string;
  /** 人工核准的中文简称/英文缩写等别名 */
  aliases?: string[];
  /** 面向使用者的公开备注（如黑版说明、来源说明），不含内部审核信息 */
  note?: string;
  category: tCategory | CategoryPair | CategoryTriple;
  route: StoredAssetFile;
  wordmark?: StoredAssetFile;
  url?: string;
  /** 添加日期 YYYY-MM-DD，仅最新条目由 Admin 入库写入；老数据缺省 */
  addedAt?: string;
}
