/*
 * [INPUT]: 无运行时依赖，内置紧凑汉字拼音表、补全字表与常见多音词组覆盖
 * [OUTPUT]: 对外提供 getPinyinForms（全拼与首字母，不混入缺字汉字）与兼容接口 pinyinMatch
 * [POS]: utils 的拼音搜索核心，仅在用户触发搜索时动态加载
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

const PACKED =
  "ding:丁定钉顶|wan:万丸湾|san:三|shang:上商|xia:下厦夏峡|bu:不部|yu:与余宇昱玉羽育语雨鱼|shi:世事士实市师施时氏石视识诗适|ye:业液|dong:东冻动懂|yan:严沿炎烟研颜|zhong:中众重|feng:丰凤风|lin:临林麟|dan:丹旦郸|wei:为卫威微潍维韦|li:丽力哩理立莉里黎|yi:义医宜意易沂益移蚁译|zhi:之支智枝植治知祉纸芝质|wu:乌五无武污物雾|hu:乎互湖瑚葫虎|le:乐勒|jiu:九玖究|shu:书术舒|qian:乾千|yun:云运韵|ya:亚牙雅|jiao:交娇教焦骄|chan:产|jing:京经靖|liang:亮粮良|ren:人任|jin:今晋津进金锦|lun:仑|ta:他塔|fu:付复富府抚浮福肤芙负阜|fen:份|qi:企其奇契气汽齐|you:优友有油邮|huo:伙火货|hui:会徽慧汇灰|chuan:传川|ban:伴半瓣|di:低地帝迪|ti:体|zuo:作|cu:促|bao:保包宝报暴雹|xin:信新芯|bei:倍北呗|hou:候后|jie:借杰洁结节|jian:健减建|chu:储出初础|er:儿尔|yuan:元原源远院|guang:光广|ke:克刻可客氪科|gong:公工贡|liu:六柳流|lan:兰蓝|guan:关莞|xing:兴幸性星行邢|nei:内|zai:再灾|nong:农浓|bing:冰|leng:冷|fan:凡梵樊翻范|kai:凯开|dao:刀导岛道|chuang:创|bie:别|ju:剧巨|kan:勘|hua:化华画花|qu:区曲|nan:南|bo:博播波渤|ka:卡|ji:即吉基技暨机极济积纪肌计际集饥|juan:卷|chang:厂长|fa:发法|kou:口蔻|gu:古股|tai:台太泰|hao:号好浩|si:司四思斯|he:合和河赫|tong:同童通|yin:吟引茵银音饮|zhou:周宙州|ha:哈|bi:哔比碧|tang:唐堂汤|xi:喜希息戏溪系西|jia:嘉家|zui:嘴|tuan:团|guo:国|sheng:圣生盛|zhen:圳振|fang:坊放方防|cheng:城成承橙程|zeng:增|mo:墨莫|wai:外|duo:多|da:大达|tian:天|yang:央杨氧洋漾阳|tou:头|kua:夸|nai:奈|ao:奥澳|zhuang:妆庄|miao:妙庙|mu:姆木目|na:娜|mei:媒美|zi:子字紫自资|xue:学雪|ning:宁|an:安鞍|hong:宏洪红|hai:害海|rong:容荣融|bin:宾滨|mi:密米谜|han:寒旱汉邯|dui:对|shou:寿手首|xiao:小消|shao:少绍|chen:尘晨臣|ni:尼|zhan:展|shan:山珊陕|ling:岭灵零|ba:巴芭|gan:干甘|ping:平|qing:庆擎清蜻青|ku:库酷|du:度都|kang:康|lang:廊朗浪|zhang:张|qiang:强|cai:彩财|ying:影盈营|de:德的|kuai:快|heng:恒衡|yue:悦月粤约|ge:戈格|pu:扑普浦谱|dou:抖斗豆|la:拉|zhao:招照|chi:持|kong:控空|zheng:政正郑|wen:文温问|lv:旅|zu:族|ri:日|xu:旭续蓄|ming:明铭鸣|kun:昆|chun:春|chao:朝潮超|ben:本|cun:村|tiao:条跳|hang:杭航|gou:构|zao:枣|ran:染|chai:柴|biao:标|gui:桂贵|meng:梦蒙|sen:森|ou:欧|mao:毛茂贸|min:民|shui:水|jiang:江疆降|sha:沙莎|cang:沧藏|quan:泉|lu:泸芦路陆鲁|luo:洛罗螺|ce:测|zhe:浙|lao:涝老|run:润|shen:深|hun:混|gang:港|xiang:湘祥香|dian:滇电|re:热|ai:爱|pai:牌|niu:牛|ma:玛蚂马麻|xian:现线限险|po:珀|zhu:珠竹茱|qiu:球秋|rui:瑞|gua:瓜|yong:用|liao:疗辽|bai:白百|huang:皇黄|pan:盘|ci:磁|she:社设|xiu:秀|qin:秦|chou:稠臭|qiong:穷穹|deng:等|mian:绵面|wang:网|lian:联莲连链|su:肃苏|neng:能|mai:脉迈霾|nao:脑|teng:腾|cha:茶|cao:草|yao:药钥|lai:莱|sa:萨|ting:蜓|die:蝶|xun:讯|nuo:诺|xie:谢|ze:责|pin:贫频|fei:费飞|sai:赛|che:车|sui:遂|e:鄂额饿鹅|tie:铁|suo:锁|men:门|a:阿|long:隆龙|lei:雷|shuang:霜|shun:顺|rao:饶|peng:鹏|dai:黛";

let map: Record<string, string> | null = null;

const EXTRA_CHARS: Record<string, string> = {
  亿: "yi", 仕: "shi", 佳: "jia", 前: "qian", 办: "ban", 协: "xie", 史: "shi",
  品: "pin", 喵: "miao", 声: "sheng", 常: "chang", 延: "yan", 心: "xin", 志: "zhi",
  来: "lai", 松: "song", 泊: "bo", 熟: "shu", 特: "te", 狐: "hu", 猫: "mao",
  率: "lv", 田: "tian", 盒: "he", 矿: "kuang", 肥: "fei", 胖: "pang", 艺: "yi",
  艾: "ai", 荟: "hui", 菱: "ling", 萤: "ying", 蔚: "wei", 虫: "chong", 虹: "hong",
  购: "gou", 边: "bian", 钴: "gu", 锋: "feng", 锡: "xi", 高: "gao",
};

const PHRASE_FORMS = new Map<string, [string, string]>([
  ["重庆", ["chongqing", "cq"]],
  ["银行", ["yinhang", "yh"]],
  ["音乐", ["yinyue", "yy"]],
]);

function getMap(): Record<string, string> {
  if (map) return map;
  map = {};
  for (const part of PACKED.split("|")) {
    const [py, chars] = part.split(":");
    for (const ch of chars) map[ch] = py;
  }
  Object.assign(map, EXTRA_CHARS);
  return map;
}

const formsCache = new Map<string, { full: string; initials: string }>();

export function getPinyinForms(text: string): { full: string; initials: string } {
  const cached = formsCache.get(text);
  if (cached) return cached;
  const dict = getMap();
  let full = "";
  let initials = "";
  for (let i = 0; i < text.length; ) {
    const two = text.slice(i, i + 2);
    const phrase = PHRASE_FORMS.get(two);
    if (phrase) {
      full += phrase[0];
      initials += phrase[1];
      i += 2;
      continue;
    }
    const ch = text[i];
    if (/[a-zA-Z0-9]/.test(ch)) {
      full += ch.toLowerCase();
    } else {
      const py = dict[ch];
      if (py) {
        full += py;
        initials += py[0];
      }
    }
    i += 1;
  }
  const result = { full: full.toLowerCase(), initials: initials.toLowerCase() };
  formsCache.set(text, result);
  return result;
}

export function pinyinMatch(title: string, query: string): boolean {
  const q = query.toLowerCase();
  const lower = title.toLowerCase();
  if (lower.includes(q)) return true;
  const { full, initials } = getPinyinForms(title);
  return full.includes(q) || initials.includes(q);
}
