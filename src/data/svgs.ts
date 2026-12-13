/**
 * [INPUT]: 依赖 src/server/library-index 生成的首屏切片与 static/data/svgs.json 全量索引
 * [OUTPUT]: 对外提供首屏 initialSvgs、Hero heroSvgs、totalSvgCount、lastUpdated、exampleTitles 与全量懒加载器 loadAllSvgs
 * [POS]: data 的轻量运行入口，首屏零请求渲染，完整索引按需从 CDN 拉取并单次缓存
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
// 自动生成，请勿手动编辑
import type { iSVG } from '../types/svg';

export const totalSvgCount = 919;
export const lastUpdated = "2026.08.16";
export const initialSvgs: iSVG[] = [{"id":667,"title":"北京农商银行","category":"金融支付","route":"/library/pay/BJRCB.svg","wordmark":"/library/pay/BJRCB_wordmark.svg","url":"https://www.bjrcb.com/","addedAt":"2026-12-13"},{"id":668,"title":"东莞农村商业银行","category":"金融支付","route":"/library/pay/DRCB.svg","wordmark":"/library/pay/DRCB_wordmark.svg","url":"https://www.drcbank.com/","addedAt":"2026-12-13"},{"id":669,"title":"广州农村商业银行","category":"金融支付","route":"/library/pay/GRCB.svg","wordmark":"/library/pay/GRCB_wordmark.svg","url":"https://www.grcbank.com/","addedAt":"2026-12-13"},{"id":670,"title":"重庆农村商业银行","category":"金融支付","route":"/library/pay/CQRCB.svg","wordmark":"/library/pay/CQRCB_wordmark.svg","url":"https://www.cqrcb.com/","addedAt":"2026-12-13"},{"id":671,"title":"常熟农村商业银行","category":"金融支付","route":"/library/pay/CSRCB.svg","wordmark":"/library/pay/CSRCB_wordmark.svg","url":"https://www.csrcbank.com/","addedAt":"2026-12-13"},{"id":672,"title":"张家港农村商业银行","category":"金融支付","route":"/library/pay/ZRCB.svg","wordmark":"/library/pay/ZRCB_wordmark.svg","url":"https://www.zrcbank.com/","addedAt":"2026-12-13"},{"id":76,"title":"中国科学技术协会","category":"企业组织","route":"/library/company/cast.svg","wordmark":"/library/company/cast_wordmark.svg","url":"https://www.cast.org.cn/","addedAt":"2026-08-16"},{"id":919,"title":"艾美特","category":"消费品牌","route":"/library/consumerBrands/aimeite.svg","url":"https://www.airmate-china.com/","addedAt":"2026-08-09"},{"id":75,"title":"华友钴业","category":"企业组织","route":"/library/company/Huayoucobalt.svg","addedAt":"2026-07-10"},{"id":456,"title":"爱奇艺","category":"工具产品","route":"/library/tools/iqiyi.svg","url":"https://www.iqiyi.com/","addedAt":"2026-07-10"},{"id":918,"title":"盒马","category":"消费品牌","route":"/library/consumerBrands/hema.svg","url":"https://www.freshippo.com/"},{"id":917,"title":"胖东来","category":"消费品牌","route":"/library/consumerBrands/dl.svg"},{"id":916,"title":"万达影视","category":"消费品牌","route":"/library/consumerBrands/wandaCinema.svg","wordmark":"/library/consumerBrands/wandaCinema_wordmark.svg","url":"https://www.wandacinemas.com/"},{"id":915,"title":"比格比萨","category":"消费品牌","route":"/library/consumerBrands/Bigpizza.svg","wordmark":"/library/consumerBrands/Bigpizza_wordmark.svg","url":"https://www.bigpizza.bj.cn/"},{"id":914,"title":"三福","category":"消费品牌","route":"/library/consumerBrands/sanfu.svg","wordmark":"/library/consumerBrands/sanfu_wordmark.svg","url":"https://www.sanfu.com/"},{"id":913,"title":"极狐","category":"汽车品牌","route":"/library/automotive/arcfox.svg","url":"https://www.arcfox.com.cn/"},{"id":912,"title":"蔚来","category":"汽车品牌","route":"/library/automotive/Nio.svg","url":"https://www.nio.cn/"},{"id":911,"title":"萤火虫","category":"汽车品牌","route":"/library/automotive/Firefly.svg","url":"https://www.firefly.com.cn/"},{"id":910,"title":"极氪","category":"汽车品牌","route":"/library/automotive/zeekr.svg","url":"https://www.zeekrlife.com/"},{"id":909,"title":"小鹏","category":"汽车品牌","route":"/library/automotive/xpeng.svg","url":"https://www.xiaopeng.com/"}];
export const heroSvgs: Pick<iSVG, 'title' | 'route'>[] = [{"title":"东海航空","route":"/library/airline/DonghaiAirlines.svg"},{"title":"大湾区航空","route":"/library/airline/GreaterBayAirlines.svg"},{"title":"大连航空","route":"/library/airline/DalianAirlines.svg"},{"title":"春秋航空","route":"/library/airline/SpringAirlines.svg"},{"title":"阿维塔","route":"/library/automotive/avatr.svg"},{"title":"比亚迪","route":"/library/automotive/byd.svg"},{"title":"长安汽车","route":"/library/automotive/chanan.svg"},{"title":"奇瑞汽车","route":"/library/automotive/chery.svg"},{"title":"上汽集团","route":"/library/automotive/saicMotor.svg"},{"title":"小鹏","route":"/library/automotive/xpeng.svg"},{"title":"极氪","route":"/library/automotive/zeekr.svg"},{"title":"萤火虫","route":"/library/automotive/Firefly.svg"},{"title":"蔚来","route":"/library/automotive/Nio.svg"},{"title":"极狐","route":"/library/automotive/arcfox.svg"},{"title":"三福","route":"/library/consumerBrands/sanfu.svg"},{"title":"比格比萨","route":"/library/consumerBrands/Bigpizza.svg"},{"title":"万达影视","route":"/library/consumerBrands/wandaCinema.svg"},{"title":"胖东来","route":"/library/consumerBrands/dl.svg"},{"title":"盒马","route":"/library/consumerBrands/hema.svg"},{"title":"艾美特","route":"/library/consumerBrands/aimeite.svg"}];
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
