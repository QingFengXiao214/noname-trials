export const version = "0.1.0";

export const heroes = [
  { id: "re_lvbu", name: "界吕布", group: "群", hp: 5, skills: "无双 · 利驭", style: "强攻" },
  { id: "re_zhaoyun", name: "界赵云", group: "蜀", hp: 4, skills: "龙胆 · 涯角", style: "攻守" },
  { id: "re_guanyu", name: "界关羽", group: "蜀", hp: 4, skills: "武圣 · 义绝", style: "压制" },
  { id: "re_guojia", name: "界郭嘉", group: "魏", hp: 3, skills: "天妒 · 遗计", style: "蓄势" },
  { id: "re_huangyueying", name: "界黄月英", group: "蜀", hp: 3, skills: "集智 · 奇才", style: "锦囊" },
  { id: "re_ganning", name: "界甘宁", group: "吴", hp: 4, skills: "奇袭 · 奋威", style: "破阵" },
];

export const tactics = {
  ready: { name: "筹备", effect: "每场战斗的起始手牌增加一张。" },
  inheritance: { name: "传承", effect: "开局随机获得一个额外技能。", cost: 6, requires: null },
  endure: { name: "卧薪尝胆", effect: "每场首次受到伤害后摸两张牌。", cost: 6, requires: null },
  hidden: { name: "潜龙", effect: "有空余额外技能槽时，出牌阶段可多使用一张【杀】。", cost: 12, requires: "inheritance" },
  rage: { name: "狂暴", effect: "每场体力首次降至一半或以下后，本场【杀】造成的伤害增加一点。", cost: 12, requires: "endure" },
  strike: { name: "重击技", effect: "每回合首次用【杀】造成伤害后摸一张牌。", cost: 16, requires: "hidden" },
  supply: { name: "蓄锐", effect: "每场首次摸牌阶段额外摸一张牌。", cost: 16, requires: "rage" },
  vitality: { name: "强健", effect: "征程体力上限及当前体力增加一点。" },
};

export const skills = {
  sh_sweep: { name: "奋斩", effect: "出牌阶段使用【杀】的次数上限加一。" },
  sh_blade: { name: "蓄锋", effect: "每场首次用【杀】造成伤害时，此伤害增加一点。" },
  sh_guard: { name: "坚守", effect: "每场首次受到大于一点的伤害时，此伤害减少一点。" },
  sh_refill: { name: "筹谋", effect: "结束阶段，若你至多有一张手牌，你摸一张牌。" },
  sh_rally: { name: "自若", effect: "准备阶段，若你的体力为一点，你摸一张牌。" },
  sh_reward: { name: "余势", effect: "每回合首次使用锦囊牌后，你摸一张牌。" },
};

export const items = {
  taigongyinfu: { name: "太公阴符", category: "装备", slot: "treasure", suit: "spade", number: 1, special: true, price: 220, effect: "每场起手装备。出牌阶段开始时可横置或重置一名角色，结束时可重铸一张手牌。" },
  tianjitu: { name: "天机图", category: "装备", slot: "treasure", suit: "club", number: 7, special: true, price: 210, effect: "每场起手装备。进入装备区时弃置一张其他牌，离开装备区时将手牌补至五张。" },
  guding: { name: "古锭刀", category: "装备", slot: "weapon", suit: "spade", number: 1, price: 145, effect: "每场起手装备。攻击范围二，对没有手牌的目标使用【杀】造成的伤害加一。" },
  zhuque: { name: "朱雀羽扇", category: "装备", slot: "weapon", suit: "diamond", number: 1, price: 145, effect: "每场起手装备。攻击范围四，普通【杀】可以转为火【杀】。" },
  baiyin: { name: "白银狮子", category: "装备", slot: "armor", suit: "club", number: 1, price: 150, effect: "每场起手装备。将单次受到的伤害限制为一点，失去时回复一点体力。" },
  huxinjing: { name: "护心镜", category: "装备", slot: "armor", suit: "club", number: 2, price: 135, effect: "每场起手装备。受到高额或致命伤害时，可以弃去护心镜防止该伤害。" },
  tao: { name: "桃", category: "手牌", suit: "heart", number: 5, price: 110, effect: "本趟征程每场战斗开始时额外获得一张【桃】。" },
  huogong: { name: "火攻", category: "手牌", suit: "heart", number: 2, price: 95, effect: "本趟征程每场战斗开始时额外获得一张【火攻】。" },
  wuxie: { name: "无懈可击", category: "手牌", suit: "heart", number: 1, price: 90, effect: "本趟征程每场战斗开始时额外获得一张【无懈可击】。" },
};

export const nationalCards = {
  yiyi: "以逸待劳",
  huoshaolianying: "火烧连营",
  shuiyanqijunx: "水淹七军",
  huxinjing: "护心镜",
  sanjian: "三尖两刃刀",
  jingfanma: "惊帆",
};

export const enemies = {
  sh_yaoling: { name: "幽谷妖灵", hp: 3, hand: 2, portrait: "boss_mamian", skills: [] },
  sh_shanxiao: { name: "山魈", hp: 4, hand: 3, portrait: "boss_niutou", skills: ["sh_ambush"] },
  sh_yimao: { name: "异猫", hp: 5, hand: 3, portrait: "boss_nianshou", skills: ["sh_lingdong"] },
  sh_tongzi: { name: "河中童子", hp: 4, hand: 3, portrait: "boss_shuishengonggong", skills: ["sh_tide"] },
  sh_shuigui: { name: "水魅", hp: 2, hand: 1, portrait: "boss_shuishenxuanming", skills: [] },
  sh_haishang: { name: "海和尚", hp: 4, hand: 3, portrait: "boss_mengpo", skills: ["sh_tide"] },
  sh_shenlou: { name: "蜃楼妖师", hp: 6, hand: 4, portrait: "boss_zhuoguiquxie", skills: ["kongcheng", "sh_mirror"] },
  sh_huoling: { name: "火灵", hp: 4, hand: 3, portrait: "boss_huoshenzhurong", skills: ["sh_ambush"] },
  sh_huwei: { name: "狐卫", hp: 3, hand: 2, portrait: "boss_heiwuchang", skills: [] },
  sh_jiuwei: { name: "九尾狐", hp: 7, hand: 4, portrait: "boss_diaochan", skills: ["sh_foxveil", "sh_foxphase"] },
};

export const ally = { id: "re_huatuo", name: "界华佗" };

export const chapters = [
  {
    name: "山门迷雾",
    description: "山道被雾气截断，先找出盘踞关口的异猫。",
    columns: [
      [{ id: "gate", kind: "battle", name: "幽谷初遇", enemies: ["sh_yaoling"], reward: "skill", coins: 90 }],
      [
        { id: "fog", kind: "event", name: "迷雾岔路", event: "fog" },
        { id: "ambush", kind: "elite", name: "山魈伏道", enemies: ["sh_shanxiao"], reward: "tactic", coins: 130 },
      ],
      [
        { id: "ridge-shop", kind: "shop", name: "山脚集市", stock: ["guding", "huxinjing", "tao"] },
        { id: "ridge-camp", kind: "camp", name: "松下营地" },
      ],
      [{ id: "cat", kind: "boss", name: "异猫拦路", enemies: ["sh_yimao"], reward: "gear", coins: 150 }],
    ],
  },
  {
    name: "蜃楼渡口",
    description: "循水而上，河中有妖，岸边蜃影时聚时散。",
    columns: [
      [{ id: "ferry", kind: "battle", name: "河中童子", enemies: ["sh_tongzi", "sh_shuigui"], reward: "skill", coins: 120 }],
      [
        { id: "traveler", kind: "event", name: "渡口行医", event: "traveler" },
        { id: "monk", kind: "elite", name: "海和尚", enemies: ["sh_haishang"], reward: "tactic", coins: 155 },
      ],
      [
        { id: "ferry-shop", kind: "shop", name: "渡口集市", stock: ["zhuque", "baiyin", "taigongyinfu", "huogong"] },
        { id: "ferry-camp", kind: "camp", name: "渡船歇脚" },
      ],
      [{ id: "mirage", kind: "boss", name: "蜃楼妖师", enemies: ["sh_shenlou"], reward: "tactic", coins: 180 }],
    ],
  },
  {
    name: "狐火深处",
    description: "沿荒台的狐火前行，九尾的真身就在山中。",
    columns: [
      [{ id: "embers", kind: "battle", name: "荒台狐火", enemies: ["sh_huoling"], reward: "skill", coins: 140 }],
      [
        { id: "wish", kind: "event", name: "荒庙夜话", event: "wish" },
        { id: "guards", kind: "elite", name: "狐卫合围", enemies: ["sh_huwei", "sh_huwei"], reward: "gear", coins: 180 },
      ],
      [
        { id: "temple-shop", kind: "shop", name: "山神小市", stock: ["tianjitu", "taigongyinfu", "baiyin", "wuxie"] },
        { id: "temple-camp", kind: "camp", name: "荒庙营地" },
      ],
      [{ id: "fox", kind: "boss", name: "九尾现身", enemies: ["sh_jiuwei"], reward: null, coins: 250 }],
    ],
  },
];

export const encounters = Object.fromEntries(chapters.flatMap((chapter) =>
  chapter.columns.flat().map((encounter) => [encounter.id, encounter])
));

export const kindInfo = {
  battle: { label: "战役", mark: "战", note: "击败敌人后选择一份奖励" },
  elite: { label: "精英战役", mark: "精", note: "挑战更强的敌人，获得额外铜钱" },
  event: { label: "奇遇", mark: "遇", note: "在路上做一个取舍" },
  shop: { label: "集市", mark: "市", note: "用铜钱购置征程物资" },
  camp: { label: "营地", mark: "歇", note: "回复体力或解锁技能槽" },
  boss: { label: "首领", mark: "首", note: "战胜关底首领，进入下一章" },
};

export const events = {
  fog: {
    text: "路旁古碑下压着一枚铜钱袋。雾中传来呼救声，正是古碑指向的方向。",
    choices: [
      { label: "循声入雾", effect: "获得额外技能「自若」", grant: { skill: "sh_rally" } },
      { label: "拾起钱袋", effect: "获得 110 铜钱", grant: { coins: 110 } },
    ],
  },
  traveler: {
    text: "一位医者正在渡口为人治伤。得知你要进蜃楼，他愿意与你同行。",
    choices: [
      { label: "请医者同行", effect: "界华佗加入，从下一战开始助阵", grant: { ally: true } },
      { label: "领一份伤药", effect: "回复 2 点体力，并获得 60 铜钱", grant: { hp: 2, coins: 60 } },
    ],
  },
  wish: {
    text: "庙中石狐前尚有一炷未燃尽的香。旁边摆着旧甲，也有人留下了买路钱。",
    choices: [
      { label: "取走旧甲", effect: "获得装备「护心镜」", grant: { item: "huxinjing" } },
      { label: "向山神借势", effect: "获得战法「强健」", grant: { tactic: "vitality" } },
      { label: "收下买路钱", effect: "获得 160 铜钱", grant: { coins: 160 } },
    ],
  },
};

export function portraitPath(id) {
  return "./image/character/" + id + ".jpg";
}
