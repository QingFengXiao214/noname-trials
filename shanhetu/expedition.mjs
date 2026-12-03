export const difficultyNames = ["普通", "中等", "困难", "噩梦", "炼狱"];

export function difficultyOf(rank) {
  const tier = Math.floor(rank / 5);
  const level = rank % 5 + 1;
  return {
    rank, tier, level, name: difficultyNames[tier] + " " + level,
    health: tier + (level >= 3 ? 1 : 0) + (level === 5 ? 1 : 0),
    opening: Number(tier >= 2) + Number(tier === 4 && level >= 4),
    draw: Number(tier >= 3),
  };
}

export const advancedTactics = {
  double: { name: "二连击", effect: "出牌阶段可额外使用一张【杀】。", cost: 8, requires: "ready" },
  plenty: { name: "多多益善", effect: "每场增加两张起始手牌。", cost: 14, requires: "double" },
  handplay: { name: "手到擒来", effect: "每回合使用第四张牌后摸两张牌。", cost: 22, requires: "plenty" },
  opening: { name: "当头一棒", effect: "每场首次用【杀】命中目标时，伤害加一。", cost: 12, requires: "double" },
  weakness: { name: "弱袭", effect: "每回合首次以【杀】命中手牌少于体力的敌方角色时，伤害加一。", cost: 16, requires: "opening" },
  reach: { name: "远击", effect: "用【杀】对距离大于一的敌方角色造成的伤害加一。", cost: 20, requires: "weakness" },
  fireline: { name: "迅雷猛火", effect: "每回合首次对敌方造成属性伤害时，伤害加一。", cost: 18, requires: "strike" },
  ghost: { name: "五鬼搬运", effect: "每场首次准备阶段从一名有手牌的敌方角色处随机获得一张牌。", cost: 14, requires: "inheritance" },
  seal: { name: "稳扎稳打", effect: "每场首次受到大于一点的伤害时，伤害减一。", cost: 12, requires: "endure" },
  return: { name: "乘势追击", effect: "每当你击败一名敌方角色，摸两张牌。", cost: 18, requires: "strike" },
  hoard: { name: "守财奴", effect: "携带至少 300 铜钱时，每场首次以【杀】命中时伤害加一。", cost: 22, requires: "weakness" },
  hearty: { name: "强健体魄", effect: "获得时体力上限和体力加一。战胜首领后回复两点体力。", cost: 20, requires: "seal" },
  recruit: { name: "同袍", effect: "界华佗从下一场战役开始助阵。", cost: 24, requires: "hearty" },
  atelier: { name: "开卷", effect: "收到战法时解锁一个额外技能槽。", cost: 18, requires: "inheritance" },
  market: { name: "苦心经营", effect: "征程中所有集市商品八折。", cost: 10, requires: "ready" },
  dowry: { name: "兵精粮足", effect: "获得时得到 180 铜钱和一张随行【桃】。", cost: 18, requires: "market" },
};

const equipment = (name, suit, number, price, slot, effect) => ({ name, suit, number, price, slot, effect, category: "装备" });
const card = (name, suit, number, price, extra = {}) => ({
  name, suit, number, price, effect: "每场起手额外获得一张【" + name + "】。", category: "手牌", ...extra,
});
export const extraItems = {
  qinggang: equipment("青釭剑", "spade", 6, 150, "weapon", "每场起手装备。用【杀】指定目标后无视其防具。"),
  zhuge: equipment("诸葛连弩", "diamond", 1, 210, "weapon", "每场起手装备。出牌阶段可额外使用【杀】。"),
  bagua: equipment("八卦阵", "club", 2, 165, "armor", "每场起手装备。需要【闪】时可判定，红色视为打出【闪】。"),
  renwang: equipment("仁王盾", "club", 2, 160, "armor", "每场起手装备。黑色【杀】对你无效。"),
  tengjia: equipment("藤甲", "club", 2, 130, "armor", "每场起手装备。防普通【杀】和部分群体锦囊，受到火焰伤害增加。"),
  jingfanma: equipment("惊帆", "heart", 3, 115, "offensive", "每场起手装备。与其他角色的距离减一。"),
  dilu: equipment("的卢", "club", 5, 115, "defensive", "每场起手装备。其他角色与你的距离加一。"),
  shan: card("闪", "heart", 8, 70),
  sha: card("杀", "spade", 8, 80),
  leisha: card("雷杀", "spade", 7, 90, { card: "sha", nature: "thunder", art: "sha" }),
  tiesuo: card("铁索连环", "club", 10, 75),
  wuzhong: card("无中生有", "heart", 7, 130),
  juedou: card("决斗", "club", 1, 85),
  guohe: card("过河拆桥", "spade", 4, 105),
  jiu: card("酒", "diamond", 9, 105),
};

const enemy = (name, hp, hand, portrait, skills) => ({ name, hp, hand, portrait: "boss_" + portrait, skills });
export const extraEnemies = {
  sh_baiyuan: enemy("伏山白猿", 3, 2, "baiwuchang", ["sh_rush"]),
  sh_shikui: enemy("青石傀儡", 3, 1, "qingmushilian", ["sh_scales"]),
  sh_shujing: enemy("树灵", 3, 2, "shujing", ["sh_tide"]),
  sh_yanniu: enemy("怨牛", 6, 3, "niutou", ["sh_reflection", "sh_rush"]),
  sh_fengshi: enemy("风祀妖使", 4, 2, "yanling", ["sh_mirror"]),
  sh_fengyan: enemy("祭阵", 2, 1, "mingxingzhu", ["sh_mend"]),
  sh_feiduan: enemy("飞断", 6, 3, "heiwuchang", ["sh_reflection", "sh_sever"]),
  sh_xiangliu: enemy("相柳", 7, 4, "xiangliu", ["sh_scales", "sh_poison"]),
  sh_zhenjia: enemy("妖僧真迦", 7, 4, "zhuoguiquxie", ["sh_mirror", "sh_rush"]),
  sh_oldman: enemy("执棋老者", 6, 4, "zuoci", ["sh_mirror", "sh_fog"]),
  sh_moxiang: enemy("魔像", 4, 2, "mo", ["sh_reflection"]),
  sh_wang: enemy("水魍", 4, 2, "wang", ["sh_poison"]),
  sh_yecha: enemy("摩罗夜叉", 5, 3, "yecha", ["sh_blade", "sh_feather"]),
  sh_mohuo: enemy("狐焰", 3, 2, "chiyanshilian", ["sh_rush"]),
  sh_foxguard: enemy("镇殿狐卫", 3, 2, "luocha", ["sh_scales"]),
  sh_shadowfox: enemy("九尾化身", 5, 3, "diaochan", ["sh_fog", "sh_foxveil"]),
  sh_night: enemy("夜行妖", 4, 3, "mamian", ["sh_fog"]),
  sh_chisong: enemy("赤松守妖", 5, 3, "huoshenzhurong", ["sh_blade", "sh_poison"]),
  sh_foxking: enemy("九尾狐", 9, 5, "diaochan", ["sh_foxveil", "sh_foxphase", "sh_fog"]),
};

const fight = (id, name, enemies, coins, reward = "mixed", kind = "battle") => ({ id, name, enemies, coins, reward, kind });
const way = (id, name, event) => ({ id, name, event, kind: "event" });
const camp = (id, name) => ({ id, name, kind: "camp" });
const shop = (id, name, stock = []) => ({ id, name, stock, kind: "shop" });

const additions = [
  [
    [fight("ridge-apes", "古树白猿", ["sh_baiyuan"], 125, "skill"), way("ridge-altar", "古碑问路", "shrine")],
    [fight("ridge-stone", "石阵", ["sh_shikui", "sh_fengshi"], 155, "mixed", "elite"), fight("ridge-fox", "林中借火", ["sh_fengshi"], 110, "tactic")],
    [shop("ridge-deep-shop", "古道驿马", ["dilu", "qinggang"]), camp("ridge-rest", "松溪夜宿"), way("ridge-ogre", "山泽异术", "hermit")],
    [fight("ridge-ghosts", "巡山二鬼", ["sh_shanxiao", "sh_yaoling"], 140, "mixed"), way("ridge-mercy", "古桥药篓", "medicine")],
    [camp("ridge-summit", "登山歇脚"), fight("ridge-totem", "妖祭", ["sh_fengshi", "sh_fengyan"], 175, "tactic", "elite")],
  ],
  [
    [fight("ferry-tea", "茶之花", ["sh_shujing", "sh_wang"], 155, "skill"), way("ferry-temple", "断桥石像", "shrine")],
    [fight("ferry-abyss", "暗潮", ["sh_tongzi", "sh_wang"], 175, "gear"), fight("ferry-cut", "不死客", ["sh_feiduan"], 215, "tactic", "elite")],
    [shop("ferry-corner", "回潮市集", ["baiyin", "taigongyinfu"]), camp("ferry-hollow", "水杉树洞"), way("ferry-wisdom", "棋盘残局", "oldboard")],
    [fight("ferry-wave", "水阵合围", ["sh_haishang", "sh_shuigui"], 165, "mixed"), fight("ferry-snake", "八首蛇影", ["sh_xiangliu"], 225, "skill", "elite")],
    [camp("ferry-last-rest", "蜃船月下"), shop("ferry-wreck", "沉舟杂货", ["tianjitu", "wuzhong"]), way("ferry-favor", "折舟相赠", "guide")],
  ],
  [
    [fight("fox-nightfall", "夜袭", ["sh_shadowfox"], 195, "tactic"), way("fox-tribute", "荒庙献祭", "foxdeal")],
    [fight("fox-wrath", "怒火", ["sh_yecha", "sh_mohuo"], 220, "skill", "elite"), fight("fox-stairs", "暗阶杀阵", ["sh_night", "sh_mohuo"], 180, "mixed")],
    [camp("fox-stones", "狐台扎营"), shop("fox-salvage", "灯下鬼市", ["tianjitu", "taigongyinfu", "zhuge"]), way("fox-spring", "山泉洗剑", "wash")],
    [fight("fox-flames", "焚林", ["sh_chisong", "sh_mohuo"], 200, "mixed"), fight("fox-trial", "守殿法阵", ["sh_moxiang", "sh_fengyan"], 240, "gear", "elite")],
    [camp("fox-last-rest", "殿前余烬"), shop("fox-last-shop", "终夜行商", ["baiyin", "wuzhong"])],
  ],
];
const bosses = [
  [
    fight("ridge-yanniu", "怨牛镇山", ["sh_yanniu"], 200, "tactic", "boss"),
    fight("ridge-mistcat", "山门异兽", ["sh_yimao", "sh_shikui"], 200, "mixed", "boss"),
  ],
  [
    fight("ferry-weichi", "执棋老者", ["sh_oldman", "sh_moxiang"], 255, "tactic", "boss"),
    fight("ferry-zhenjia", "妖僧真迦", ["sh_zhenjia", "sh_fengyan"], 260, "gear", "boss"),
    fight("ferry-serpent", "相柳出水", ["sh_xiangliu", "sh_wang"], 260, "mixed", "boss"),
  ],
  [fight("fox-king", "万妖之王", ["sh_foxking", "sh_foxguard", "sh_mohuo"], 310, null, "boss")],
];

export function expandChapters(legacyChapters) {
  return legacyChapters.map((chapter, index) => ({
    ...chapter,
    columns: [...chapter.columns.slice(0, 3), ...additions[index], bosses[index]],
  }));
}

const option = (label, effect, grant) => ({ label, effect, grant });
export const extraEvents = {
  shrine: {
    text: "古器记下了法阵纹样。若耗一晚参悟，便可多容纳一门技艺。",
    choices: [option("参悟古阵", "解锁一格额外技能槽，已满时获得 110 铜钱", { slot: true, excess: 110 }),
      option("收拾旧物", "获得随行【无懈可击】和 75 铜钱", { item: "wuxie", coins: 75 })],
  },
  hermit: {
    text: "隐士问你想学快刀，还是借一套护具。",
    choices: [option("练快刀", "学会咆哮", { skill: "paoxiao" }), option("借护具", "获得仁王盾", { item: "renwang" })],
  },
  medicine: {
    text: "药篓里余着两帖草药，挎篓人指着水路请你自取。",
    choices: [option("煎一帖服下", "回复 3 点体力", { hp: 3 }), option("留待交战", "获得随行【桃】和 50 铜钱", { item: "tao", coins: 50 })],
  },
  oldboard: {
    text: "棋院落着未收的一局黑白子。推演残局，或可摸清敌人的路数。",
    choices: [option("推演残局", "学会制衡", { skill: "zhiheng" }), option("收下棋匣", "获得 150 铜钱", { coins: 150 })],
  },
  guide: {
    text: "渡船搁浅，船夫向你递来能治内伤的药。他也认识能替人开路的郎中。",
    choices: [option("请郎中助阵", "界华佗加入队伍", { ally: true }), option("带上备用药物", "回复 2 点体力，获得 100 铜钱", { hp: 2, coins: 100 })],
  },
  foxdeal: {
    text: "石狐背后垂着两盏灯。一盏照见你的影子，一盏照见未出鞘的剑。",
    choices: [option("照影", "学会看破", { skill: "kanpo" }), option("照剑", "获得战法「当头一棒」", { tactic: "opening" }),
      option("熄灯退出", "回复两点体力，获得 110 铜钱", { hp: 2, coins: 110 })],
  },
  wash: {
    text: "洗剑石旁清泉未染狐火。石上有半部古书。",
    choices: [option("读书", "解锁一格额外技能槽，已满时学会奇才", { slot: true, excessSkill: "qicai" }),
      option("引泉煮水", "回复至满体力", { hp: 20 })],
  },
};
