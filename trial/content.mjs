import { roster } from "../roster.mjs";

export const version = "0.2.0";
export const heroes = roster;
export const roles = ["先锋", "中坚", "大将"];
export const defaultTeam = ["re_zhaoyun", "re_huatuo", "re_sunquan"];
export const regions = ["四象镇域", "四凶破封", "岁关除祟"];

export const difficulties = {
  normal: { name: "普通", extraHp: 0, draw: 2, startingHand: 4, enemyCards: 0, stronger: false, recovery: 2 },
  hard: { name: "困难", extraHp: 2, draw: 2, startingHand: 4, enemyCards: 1, stronger: true, recovery: 1 },
  nightmare: { name: "噩梦", extraHp: 4, draw: 3, startingHand: 4, enemyCards: 1, stronger: true, recovery: 1 },
};

export const nations = {
  yiyi: "以逸待劳",
  huoshaolianying: "火烧连营",
  shuiyanqijunx: "水淹七军",
  huxinjing: "护心镜",
  sanjian: "三尖两刃刀",
  jingfanma: "惊帆",
};

export const rewards = {
  drum: { name: "战鼓", kind: "祝福", mark: "鼓", detail: "每关额外摸一张起始手牌。" },
  edge: { name: "锋刃", kind: "祝福", mark: "锋", detail: "每关首次对首领造成的伤害增加 1 点。" },
  guard: { name: "护符", kind: "祝福", mark: "符", detail: "每关首次受到的伤害减少 1 点。" },
  tonic: { name: "参汤", kind: "祝福", mark: "养", detail: "每关的体力上限增加 1 点。" },
  pouch: { name: "随军药囊", kind: "祝福", mark: "药", detail: "每关起手额外获得一张【桃】。" },
  shot: { name: "弦上之矢", kind: "祝福", mark: "箭", detail: "每关起手额外获得一张【雷杀】。" },
  fan: { name: "朱雀羽扇", kind: "军争装备", card: ["diamond", 1, "zhuque"], slot: "weapon", detail: "每关自动装备。可把普通【杀】转成火【杀】。" },
  blade: { name: "古锭刀", kind: "军争装备", card: ["spade", 1, "guding"], slot: "weapon", detail: "每关自动装备。用【杀】伤害没有手牌的目标时，伤害增加 1 点。" },
  mirror: { name: "护心镜", kind: "国战装备", card: ["club", 2, "huxinjing"], slot: "armor", detail: "每关自动装备。受到高额或致命伤害时，可弃置护心镜防止之。" },
  lion: { name: "白银狮子", kind: "军争装备", card: ["club", 1, "baiyin"], slot: "armor", detail: "每关自动装备。将单次受到的伤害限制为 1 点，失去时回复体力。" },
  talisman: { name: "太公阴符", kind: "特殊装备", card: ["spade", 1, "taigongyinfu"], slot: "treasure", detail: "每关自动装备。出牌阶段开始时可横置或重置一名角色，结束时可重铸一张手牌。" },
  chart: { name: "天机图", kind: "特殊装备", card: ["club", 7, "tianjitu"], slot: "treasure", detail: "每关自动装备。入场时弃置一张其他牌，离场时将手牌补至五张。" },
  refresh: { name: "整备物资", kind: "祝福", mark: "备", detail: "每关起手额外获得一张【闪】。" },
  chain: { name: "解厄绳", kind: "祝福", mark: "绳", detail: "每关起手额外获得一张【铁索连环】。" },
  spirit: { name: "辟邪符", kind: "祝福", mark: "邪", detail: "每关起手额外获得一张【无懈可击】。" },
  resolve: { name: "振旅", kind: "祝福", mark: "旅", detail: "每关第一次摸牌阶段额外摸两张牌。" },
  bow: { name: "麒麟弓", kind: "标准装备", card: ["heart", 5, "qilin"], slot: "weapon", detail: "每关自动装备。用【杀】造成伤害时可弃置目标一匹坐骑。" },
  crossbow: { name: "诸葛连弩", kind: "标准装备", card: ["club", 1, "zhuge"], slot: "weapon", detail: "每关自动装备。出牌阶段可额外使用【杀】。" },
  bagua: { name: "八卦阵", kind: "标准装备", card: ["spade", 2, "bagua"], slot: "armor", detail: "每关自动装备。需要【闪】时可判定，红色视为打出【闪】。" },
  horse: { name: "惊帆", kind: "国战装备", card: ["heart", 3, "jingfanma"], slot: "offensive", detail: "每关自动装备。计算与其他角色的距离时减一。" },
};

export const minions = {
  bt_scout: { name: "巡山兽", hp: 2, hand: 2, portrait: "boss_yanling", detail: "第一轮出牌阶段额外使用一张【杀】。", skill: "bt_scout_attack" },
  bt_ember: { name: "火灵", hp: 2, hand: 2, portrait: "boss_chiyanshilian", detail: "被击败时向击杀者掷出余火，造成 1 点火焰伤害。", skill: "bt_ember_burst" },
  bt_ward: { name: "守阵石", hp: 3, hand: 1, portrait: "boss_mingxingzhu", detail: "在场时替首领分担每轮受到的第一点伤害。", skill: "bt_ward_shield" },
  bt_healer: { name: "祀木灵", hp: 3, hand: 2, portrait: "boss_qingmushilian", detail: "结束阶段为受伤的首领回复 1 点体力。", skill: "bt_heal_boss" },
  bt_hunter: { name: "逐影兽", hp: 3, hand: 2, portrait: "boss_wang", detail: "每回合第一次以【杀】命中手牌少于两张的角色时，伤害加一。", skill: "bt_hunter_strike" },
  bt_zhuyin: { name: "烛阴", hp: 4, hand: 2, portrait: "boss_zhuyin", detail: "准备阶段若首领手牌少于三张，给它补一张牌。", skill: "bt_zhuyin_aid" },
  bt_servant: { name: "年兽仆从", hp: 3, hand: 2, portrait: "boss_mo", detail: "自己的【杀】造成伤害后，年兽摸一张牌。", skill: "bt_servant_aid" },
};

const bosses = [
  {
    id: "bt_qinglong", name: "青龙", place: "东极雷泽", color: "jade", portrait: "boss_qinglong",
    hp: 7, hand: 3, minions: ["bt_scout"], supply: ["club", 10, "tiesuo"], supplyName: "铁索连环",
    guide: "可以用【铁索连环】解除横置，防止下一招惊雷沿队伍传导。",
    moves: ["cloud", "thunder"], offers: ["drum", "edge", "mirror", "pouch", "blade"],
  },
  {
    id: "bt_zhuque", name: "朱雀", place: "南明火台", color: "vermilion", portrait: "boss_zhuque",
    hp: 8, hand: 3, minions: ["bt_ember"], supply: ["heart", 8, "shan"], supplyName: "闪",
    guide: "红色手牌可以挡下一次流火。出牌时记得留一张。",
    moves: ["flames", "preen"], offers: ["guard", "shot", "fan", "talisman", "drum"],
  },
  {
    id: "bt_baihu", name: "白虎", place: "西山石门", color: "gold", portrait: "boss_baihu",
    hp: 9, hand: 3, minions: ["bt_scout", "bt_hunter"], supply: ["diamond", 6, "shan"], supplyName: "闪",
    guide: "扑击会额外使用【杀】。优先保留【闪】或护甲。",
    moves: ["pounce", "prowl"], offers: ["tonic", "guard", "lion", "chart", "edge"],
  },
  {
    id: "bt_xuanwu", name: "玄武", place: "北海寒潭", color: "water", portrait: "boss_xuanwu",
    hp: 10, hand: 3, minions: ["bt_ward", "bt_scout"], supply: ["spade", 6, "sha", "thunder"], supplyName: "雷杀",
    guide: "玄武合甲后，属性伤害可以直接破甲。保留【无懈可击】可以应付反潮。",
    moves: ["shell", "tide"], offers: ["pouch", "shot", "fan", "talisman", "refresh"],
  },
  {
    id: "bt_hundun", name: "混沌", place: "无目荒原", color: "water", portrait: "boss_hundun",
    hp: 10, hand: 4, minions: ["bt_ward", "bt_zhuyin"], supply: ["heart", 12, "guohe"], supplyName: "过河拆桥",
    guide: "闭目会丢弃你的高牌量队友的牌，开眼时可趁没有背甲集火。",
    moves: ["blind", "shell", "smash"], offers: ["spirit", "resolve", "bagua", "guard", "edge"],
  },
  {
    id: "bt_qiongqi", name: "穷奇", place: "逆风谷", color: "gold", portrait: "boss_qiongqi",
    hp: 10, hand: 4, minions: ["bt_hunter", "bt_zhuyin"], supply: ["heart", 5, "tao"], supplyName: "桃",
    guide: "先救低体力队友。穷奇会决斗体力最低者，逐影兽也会攻击缺手牌的目标。",
    moves: ["duel", "rally", "pounce"], offers: ["tonic", "mirror", "bow", "shot", "drum"],
  },
  {
    id: "bt_taowu", name: "梼杌", place: "顽石岭", color: "jade", portrait: "boss_taowu",
    hp: 11, hand: 4, minions: ["bt_ward", "bt_healer"], supply: ["club", 3, "guohe"], supplyName: "过河拆桥",
    guide: "尽快处理祀木灵。梼杌会震掉前排的装备，打法上给武器留一个回合窗口。",
    moves: ["sunder", "shell", "smash"], offers: ["crossbow", "talisman", "spirit", "guard", "horse"],
  },
  {
    id: "bt_taotie", name: "饕餮", place: "吞云洞", color: "red", portrait: "boss_taotie",
    hp: 12, hand: 4, minions: ["bt_zhuyin", "bt_hunter"], supply: ["spade", 11, "wuxie"], supplyName: "无懈可击",
    guide: "吞食会从手牌最多的队友处夺牌。尽量在它行动前用掉手中的关键牌。",
    moves: ["devour", "assault", "sniff"], offers: ["chart", "pouch", "edge", "bagua", "resolve"],
  },
  {
    id: "bt_bifang", name: "毕方", place: "燎原渡", color: "vermilion", portrait: "boss_bifang",
    hp: 12, hand: 4, minions: ["bt_ember", "bt_ember"], supply: ["club", 10, "tiesuo"], supplyName: "铁索连环",
    guide: "队友横置时，一次火伤会蔓延。注意击杀火灵也会触发火伤。",
    moves: ["cloud", "inferno", "flames"], offers: ["lion", "spirit", "chain", "shot", "tonic"],
  },
  {
    id: "bt_yingzhao", name: "英招", place: "天圃石门", color: "jade", portrait: "boss_yingzhao",
    hp: 12, hand: 4, minions: ["bt_ward", "bt_healer"], supply: ["heart", 7, "guohe"], supplyName: "过河拆桥",
    guide: "英招会为随从补给，并对装备最齐的人施放水淹七军。可以先破阵石再打首领。",
    moves: ["rally", "tide", "repair"], offers: ["fan", "bow", "talisman", "pouch", "edge"],
  },
  {
    id: "bt_zhuyan", name: "朱厌", place: "兵戈原", color: "gold", portrait: "boss_zhuyan",
    hp: 12, hand: 4, secondHp: 6, minions: ["bt_hunter", "bt_zhuyin"], supply: ["heart", 2, "shan"], supplyName: "闪",
    guide: "首次击倒朱厌后，它会以战狂形态复起。留好【闪】和【杀】应对乱战。",
    moves: ["duel", "rally", "pounce"], secondMoves: ["assault", "smash", "pounce"],
    secondName: "战狂朱厌", offers: ["chart", "mirror", "guard", "fan", "resolve"],
  },
  {
    id: "bt_nian", name: "年兽", place: "除夕城关", color: "red", portrait: "boss_nianshou",
    hp: 14, hand: 4, secondHp: 8, secondName: "暴怒年兽", secondPortrait: "boss_nianshou_baonu",
    minions: ["bt_servant", "bt_servant"], supply: ["heart", 2, "huogong"], supplyName: "火攻",
    guide: "火伤能压住下一次夜袭或怒吼。也可在招式发动时弃置一张红色手牌当爆竹。击倒年兽一次后，它会转入暴怒。",
    moves: ["night", "sniff"], secondMoves: ["roar", "embers"],
  },
];

export const stages = bosses.map((boss, index) => ({ ...boss, region: Math.floor(index / 4) }));
export const bossesById = Object.fromEntries(stages.map((boss) => [boss.id, boss]));
export const legacyRoute = [...stages.slice(0, 4).map(({ id }) => id), "bt_nian"];
export const defaultRoute = stages.map(({ id }) => id);

export const moveInfo = {
  cloud: { name: "行云", effect: "横置至多两名队员。", cue: "被横置后可用【铁索连环】重置自己。" },
  thunder: { name: "惊雷", effect: "对一名横置队员造成 {power} 点雷伤。若无人横置，青龙摸一张牌。", cue: "属性伤害可沿铁索传导。", power: 1 },
  flames: { name: "流火", effect: "手牌最多的队员弃一张红色手牌，或受到 {power} 点火伤。", cue: "留一张红牌就能挡下流火。", power: 1 },
  preen: { name: "振羽", effect: "朱雀额外摸一张牌。", cue: "" },
  pounce: { name: "扑击", effect: "对体力最低的队员额外使用一张【杀】，伤害值为 {power}。", cue: "可以用【闪】响应。", power: 1 },
  prowl: { name: "踞视", effect: "白虎额外摸一张牌。", cue: "" },
  shell: { name: "合甲", effect: "玄武架起背甲。下一次普通伤害减 1，属性伤害直接破甲。", cue: "用火或雷破甲，伤害照常结算。" },
  tide: { name: "反潮", effect: "收起背甲，对装备最多的队员使用【水淹七军】。", cue: "可用【无懈可击】抵消。" },
  night: { name: "夜袭", effect: "体力最低的队员受到 {power} 点伤害，可弃红牌当爆竹挡下。", cue: "此前打出火伤也能压住夜袭。", power: 1 },
  sniff: { name: "寻火", effect: "年兽额外摸一张牌。", cue: "" },
  roar: { name: "怒吼", effect: "每名队员须弃一张红色手牌当爆竹，否则受到 {power} 点伤害。", cue: "此前打出火伤也能压住怒吼。", power: 1 },
  embers: { name: "踏焰", effect: "暴怒年兽额外摸一张牌。", cue: "" },
  blind: { name: "闭目", effect: "弃置手牌最多的队员一张牌，首领摸一张牌。", cue: "可提前用掉关键的手牌。" },
  smash: { name: "重踏", effect: "对体力最高的队员造成 {power} 点普通伤害。", cue: "护甲和护符能减轻伤害。", power: 1 },
  duel: { name: "邀战", effect: "对体力最低的队员使用【决斗】。", cue: "多留一张【杀】。" },
  rally: { name: "聚兽", effect: "首领与在场随从各摸一张牌。", cue: "优先击败会治疗或护主的随从。" },
  sunder: { name: "震甲", effect: "弃置装备最多的队员一张装备，其无装备则弃一张手牌。", cue: "可留副装备来分散损失。" },
  devour: { name: "吞食", effect: "获得手牌最多的队员一张手牌，若其没有手牌，则吸走 1 点体力。", cue: "让吃牌的人手里留可舍弃的牌。" },
  assault: { name: "乱战", effect: "额外使用【南蛮入侵】。", cue: "队伍保留【杀】或【无懈可击】。" },
  inferno: { name: "横焰", effect: "优先攻击横置队员，造成 {power} 点火伤。", cue: "提前解除横置，避免连环伤害。", power: 1 },
  repair: { name: "回护", effect: "为一名受伤的随从回复 1 点体力，若无受伤随从则自己摸一张牌。", cue: "集中处理一个随从能躲过回复。" },
};

export function nextMove(stage, step, phase, difficulty, doused = false) {
  const pattern = phase ? stage.secondMoves : stage.moves;
  const id = pattern[step % pattern.length];
  const move = moveInfo[id];
  const power = move.power ? move.power + Number(difficulties[difficulty].stronger) : 0;
  const tempered = doused && (id === "night" || id === "roar");
  return {
    id, name: move.name, power, tempered,
    effect: tempered ? "受到火伤压制，这次招式会取消。" : move.effect.replace("{power}", power),
    cue: tempered ? "" : move.cue,
  };
}

export const heroImage = (id) => "./" + heroes[id].portrait;
export const bossImage = (stage) => "./image/mode/boss/character/" + stage.portrait + ".jpg";
