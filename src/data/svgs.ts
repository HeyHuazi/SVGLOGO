/**
 * [INPUT]: 依赖 src/server/library-index 生成的首屏切片与 static/data/svgs.json 全量索引
 * [OUTPUT]: 对外提供首屏 initialSvgs、Hero heroSvgs、totalSvgCount、lastUpdated、exampleTitles 与全量懒加载器 loadAllSvgs
 * [POS]: data 的轻量运行入口，首屏零请求渲染，完整索引按需从 CDN 拉取并单次缓存
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
// 自动生成，请勿手动编辑
import type { iSVG } from '../types/svg';

export const totalSvgCount = 972;
export const lastUpdated = "2026.12.14";
export const initialSvgs: iSVG[] = [{"id":77,"title":"三星","category":"企业组织","route":"/library/company/Samsung.svg","url":"https://www.samsung.com.cn/","addedAt":"2026-12-14"},{"id":78,"title":"创维","category":"企业组织","route":"/library/company/Skyworth.svg","url":"https://www.skyworth.com/","addedAt":"2026-12-14"},{"id":79,"title":"松下","category":"企业组织","route":"/library/company/Panasonic.svg","url":"https://www.panasonic.cn/","addedAt":"2026-12-14"},{"id":80,"title":"海信","category":"企业组织","route":"/library/company/Hisense.svg","url":"https://www.hisense.com.cn/","addedAt":"2026-12-14"},{"id":81,"title":"容声","category":"企业组织","route":"/library/company/Ronshen.svg","url":"https://www.ronshen.com.cn/","addedAt":"2026-12-14"},{"id":82,"title":"小天鹅","category":"企业组织","route":"/library/company/LittleSwan.svg","url":"https://www.littleswan.com/","addedAt":"2026-12-14"},{"id":83,"title":"美菱","category":"企业组织","route":"/library/company/Meiling.svg","url":"https://www.meiling.com/","addedAt":"2026-12-14"},{"id":84,"title":"长虹","category":"企业组织","route":"/library/company/Changhong.svg","url":"https://www.changhong.com/","addedAt":"2026-12-14"},{"id":85,"title":"科龙","category":"企业组织","route":"/library/company/Kelon.svg","url":"https://www.kelon.com/","addedAt":"2026-12-14"},{"id":86,"title":"康佳","category":"企业组织","route":"/library/company/Konka.svg","url":"https://www.konka.com/","addedAt":"2026-12-14"},{"id":87,"title":"志高","category":"企业组织","route":"/library/company/Chigo.svg","url":"https://www.chigo.com/","addedAt":"2026-12-14"},{"id":88,"title":"格兰仕","category":"企业组织","route":"/library/company/Galanz.svg","url":"https://www.galanz.com.cn/","addedAt":"2026-12-14"},{"id":89,"title":"方太","category":"企业组织","route":"/library/company/Fotile.svg","url":"https://www.fotile.com/","addedAt":"2026-12-14"},{"id":90,"title":"华帝","category":"企业组织","route":"/library/company/Vatti.svg","url":"https://www.vatti.com.cn/","addedAt":"2026-12-14"},{"id":91,"title":"亿田","category":"企业组织","route":"/library/company/Entive.svg","url":"https://www.entive.com/","addedAt":"2026-12-14"},{"id":92,"title":"林内","category":"企业组织","route":"/library/company/Rinnai.svg","url":"https://www.rinnai.com.cn/","addedAt":"2026-12-14"},{"id":93,"title":"能率","category":"企业组织","route":"/library/company/Noritz.svg","url":"https://www.noritz.com.cn/","addedAt":"2026-12-14"},{"id":94,"title":"前锋","category":"企业组织","route":"/library/company/Qianfeng.svg","url":"https://www.qianfeng.com/","addedAt":"2026-12-14"},{"id":95,"title":"安吉尔","category":"企业组织","route":"/library/company/Angel.svg","url":"https://www.angel.com.cn/","addedAt":"2026-12-14"},{"id":96,"title":"百吉","category":"企业组织","route":"/library/company/Baiji.svg","url":"https://www.baiji.com.cn/","addedAt":"2026-12-14"}];
export const heroSvgs: Pick<iSVG, 'title' | 'route'>[] = [{"title":"阿维塔","route":"/library/automotive/avatr.svg"},{"title":"比亚迪","route":"/library/automotive/byd.svg"},{"title":"长安汽车","route":"/library/automotive/chanan.svg"},{"title":"奇瑞汽车","route":"/library/automotive/chery.svg"},{"title":"上汽集团","route":"/library/automotive/saicMotor.svg"},{"title":"小鹏","route":"/library/automotive/xpeng.svg"},{"title":"极氪","route":"/library/automotive/zeekr.svg"},{"title":"萤火虫","route":"/library/automotive/Firefly.svg"},{"title":"蔚来","route":"/library/automotive/Nio.svg"},{"title":"极狐","route":"/library/automotive/arcfox.svg"},{"title":"三福","route":"/library/consumerBrands/sanfu.svg"},{"title":"比格比萨","route":"/library/consumerBrands/Bigpizza.svg"},{"title":"万达影视","route":"/library/consumerBrands/wandaCinema.svg"},{"title":"胖东来","route":"/library/consumerBrands/dl.svg"},{"title":"盒马","route":"/library/consumerBrands/hema.svg"},{"title":"艾美特","route":"/library/consumerBrands/aimeite.svg"},{"title":"苏宁易购","route":"/library/consumerBrands/Suning.svg"},{"title":"天猫优品","route":"/library/consumerBrands/TmallYoupin.svg"},{"title":"京东MALL","route":"/library/consumerBrands/JDMall.svg"},{"title":"工贸家电","route":"/library/consumerBrands/Gongmao.svg"}];
export const exampleTitles: string[] = ["深物业集团","小米","中国石化","五粮液","浪潮","字节跳动","腾讯","中国移动","中国人寿","国家电网","奈雪的茶","中国电信","中国联通","增长超人","凡科互动","华为","蚂蚁集团","京东科技","亚太财险","昱宁","花再","爱旭股份","北方华创","汤臣倍健","晨鸣集团","招商港口","正泰安能","正泰集团","正泰新能","大疆"];

let allSvgsPromise: Promise<iSVG[]> | null = null;
export function loadAllSvgs(): Promise<iSVG[]> {
  return (allSvgsPromise ??= fetch('/data/svgs.json')
    .then((r) => {
      if (!r.ok) throw new Error(`索引加载失败 (${r.status})`);
      return r.json() as Promise<iSVG[]>;
    })
    .catch((err) => {
      allSvgsPromise = null;
      throw err;
    }));
}
