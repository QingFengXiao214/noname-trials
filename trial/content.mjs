export const version = "0.1.0";

export const heroes = {
  re_zhaoyun: { name: "界赵云", faction: "蜀", hp: 4, skills: "龙胆 · 涯角" },
  re_guanyu: { name: "界关羽", faction: "蜀", hp: 4, skills: "武圣 · 义绝" },
  re_lvbu: { name: "界吕布", faction: "群", hp: 5, skills: "无双 · 利驭" },
  re_sunquan: { name: "界孙权", faction: "吴", hp: 4, skills: "制衡" },
  re_huangyueying: { name: "界黄月英", faction: "蜀", hp: 3, skills: "集智 · 奇才" },
  re_huatuo: { name: "界华佗", faction: "群", hp: 3, skills: "急救 · 除疠" },
};

export const difficulties = {
  normal: { name: "普通", extraHp: 0, draw: 1, startingHand: 5, enemyCards: 0, stronger: false },
  hard: { name: "困难", extraHp: 2, draw: 2, startingHand: 5, enemyCards: 1, stronger: true },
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
};

export const stages = [
  {
    id: "bt_qinglong", name: "青龙", place: "东极雷泽", color: "jade", portrait: "boss_qinglong",
    hp: 4, hand: 2, supply: ["club", 10, "tiesuo"], supplyName: "铁索连环",
    guide: "留好起手的【铁索连环】。青龙将你横置后，可以用它重置自己。",
    moves: ["cloud", "thunder"], offers: ["drum", "edge", "mirror", "pouch", "blade"],
  },
  {
    id: "bt_zhuque", name: "朱雀", place: "南明火台", color: "vermilion", portrait: "boss_zhuque",
    hp: 5, hand: 2, supply: ["heart", 8, "shan"], supplyName: "闪",
    guide: "红色手牌可以挡下一次流火。出牌时记得留一张。",
    moves: ["flames", "preen"], offers: ["guard", "shot", "fan", "talisman", "drum"],
  },
  {
    id: "bt_baihu", name: "白虎", place: "西山石门", color: "gold", portrait: "boss_baihu",
    hp: 5, hand: 3, supply: ["diamond", 6, "shan"], supplyName: "闪",
    guide: "扑击会额外使用【杀】。优先保留【闪】或护甲。",
    moves: ["pounce", "prowl"], offers: ["tonic", "guard", "lion", "chart", "edge"],
  },
  {
    id: "bt_xuanwu", name: "玄武", place: "北海寒潭", color: "water", portrait: "boss_xuanwu",
    hp: 6, hand: 3, supply: ["spade", 6, "sha", "thunder"], supplyName: "雷杀",
    guide: "玄武合甲后，属性伤害可以直接破甲。保留【无懈可击】可以应付反潮。",
    moves: ["shell", "tide"], offers: ["pouch", "shot", "fan", "talisman", "refresh"],
  },
  {
    id: "bt_nian", name: "年兽", place: "除夕城关", color: "red", portrait: "boss_nianshou",
    hp: 6, hand: 3, secondHp: 4, supply: ["heart", 2, "huogong"], supplyName: "火攻",
    guide: "火伤能压住下一次夜袭或怒吼。也可在招式发动时弃置一张红色手牌当爆竹。击倒年兽一次后，它会转入暴怒。",
    moves: ["night", "sniff"], secondMoves: ["roar", "embers"],
  },
];

export const moveInfo = {
  cloud: { name: "行云", effect: "将你横置。", cue: "被横置后可用【铁索连环】重置自己。" },
  thunder: { name: "惊雷", effect: "若你已横置，受到 {power} 点雷电伤害。否则青龙摸一张牌。", cue: "在青龙回合前解除横置。", power: 1 },
  flames: { name: "流火", effect: "弃置一张红色手牌，或受到 {power} 点火焰伤害。", cue: "留一张红牌就能挡下流火。", power: 1 },
  preen: { name: "振羽", effect: "朱雀额外摸一张牌。", cue: "" },
  pounce: { name: "扑击", effect: "白虎额外对你使用一张【杀】，伤害值为 {power}。", cue: "可以用【闪】响应。", power: 1 },
  prowl: { name: "踞视", effect: "白虎额外摸一张牌。", cue: "" },
  shell: { name: "合甲", effect: "玄武架起背甲。下一次普通伤害减 1，属性伤害直接破甲。", cue: "用火或雷破甲，伤害照常结算。" },
  tide: { name: "反潮", effect: "玄武收起背甲，对你使用【水淹七军】。", cue: "可用【无懈可击】抵消。" },
  night: { name: "夜袭", effect: "造成 {power} 点普通伤害。可弃置一张红色手牌当爆竹挡下。", cue: "此前打出火伤也能压住夜袭。", power: 1 },
  sniff: { name: "寻火", effect: "年兽额外摸一张牌。", cue: "" },
  roar: { name: "怒吼", effect: "造成 {power} 点普通伤害。可弃置一张红色手牌当爆竹挡下。", cue: "此前打出火伤也能压住怒吼。", power: 2 },
  embers: { name: "踏焰", effect: "暴怒年兽额外摸一张牌。", cue: "" },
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

export const heroImage = (id) => "./image/character/" + id + ".jpg";
export const bossImage = (stage) => "./image/mode/boss/character/" + stage.portrait + ".jpg";
