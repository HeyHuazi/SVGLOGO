/**
 * [INPUT]: 无运行时依赖，集中声明主导航、页脚导航与友情链接配置
 * [OUTPUT]: 对外提供 NavLink/FriendLink 类型、primaryNavLinks、footerNavLinks 与 friendLinks
 * [POS]: config 的站点链接单一真相源，被 Navbar 与 Footer 共同消费
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
export interface NavLink {
  name: string;
  url: string;
  external?: boolean;
}

export interface FriendLink {
  name: string;
  url: string;
}

export const primaryNavLinks: NavLink[] = [
  { name: '首页', url: '/', external: false },
  { name: '关于', url: '/about', external: false },
  { name: '赞助支持', url: 'https://afdian.com/a/heyhuazi', external: true },
];

export const footerNavLinks: NavLink[] = [
  ...primaryNavLinks,
  {
    name: '交换友链',
    url: 'https://full-avatar-ae8.notion.site/33b8b338846a8042ab06dbd6add9fae6?pvs=105',
    external: true,
  },
];

export const friendLinks: FriendLink[] = [
  { name: 'RiveCool', url: 'https://rive.cool/' },
  { name: '设计漫步周刊', url: 'https://xiaobot.net/p/DesignStroll' },
  { name: '开源服务指南', url: 'https://osguider.com/' },
  { name: '壁纸湖', url: 'https://bizihu.com/?ref=www.huazi.space' },
  { name: 'RiveCN', url: 'https://rivecn.com/' },
  { name: '液态玻璃图标库', url: 'https://liquidglassicon.designstroll.space/' },
  { name: '2025年度报告收集', url: 'https://2025app.designstroll.space/' }
];
