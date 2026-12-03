import { lib, game, ui, get, _status } from "../noname.js";
import standard from "../card/standard.js";
import extra from "../card/extra.js";
import national from "../card/guozhan.js";
import { enemies, items, nationalCards, skills, tactics } from "../shanhetu/content.mjs";
import { battleKey, companion, difficultyOf, readBattle, seededRandom, shuffle } from "../shanhetu/campaign.mjs";
import { nationalCharacters, nationalCommandCards, nationalSkills, nationalTexts, pveContent, pveGet, pvePlayer, useRosterPortraits } from "./pve-generals.js";

const isSha = (card) => card?.name === "sha";
const enemySkills = {
  sh_ambush: { name: "伏击", effect: "每场首个摸牌阶段额外摸一张牌。" },
  sh_lingdong: { name: "灵动", effect: "每场首次即将受到伤害时判定，若为红色，取消此伤害。" },
  sh_tide: { name: "回潮", effect: "每场首次受到伤害后摸一张牌。" },
  sh_mirror: { name: "镜花", effect: "每场首次成为其他角色使用的普通锦囊的目标时，此牌对你无效。" },
  sh_foxveil: { name: "狐火", effect: "每场首次用【杀】造成伤害时，此伤害增加一点。" },
  sh_foxphase: { name: "九尾", effect: "首次即将阵亡时复起至四点体力，摸两张牌。万妖之王关中额外压制你前两格额外技能至回合结束。" },
  sh_rush: { name: "急袭", effect: "每场首次出牌阶段对一名有距离的敌人额外使用一张【杀】。" },
  sh_scales: { name: "重鳞", effect: "每轮首次受到的普通伤害减一。" },
  sh_reflection: { name: "反噬", effect: "每轮首次受敌方伤害后，伤害来源失去一点体力。" },
  sh_mend: { name: "治疗法阵", effect: "结束阶段给一名其他受伤友方回复一点体力。" },
  sh_sever: { name: "血咒", effect: "首次即将阵亡时复起至三点体力。曾受火焰伤害则血咒失效。" },
  sh_poison: { name: "蚀骨", effect: "每回合首次造成伤害后，受伤角色弃掉一张手牌。" },
  sh_fog: { name: "魅步", effect: "敌方出牌阶段内至多使用一张普通锦囊。" },
  sh_feather: { name: "羽刃", effect: "准备阶段对一名手牌数至少为八的敌人造成一点火伤。" },
  sh_sorrow: { name: "悲泣", effect: "前两格额外技能因九尾悲泣而暂时失效，回合结束时恢复。" },
  sh_fog_limit: { name: "止息", effect: "此出牌阶段已经使用普通锦囊后，不能再使用普通锦囊。" },
};

const translations = {
  shanhetu: "山河图·妖", zhu: "征", fan: "妖", zhong: "友",
  zhu2: "征行", fan2: "妖方", zhong2: "同伴",
  ...Object.fromEntries(Object.entries(enemies).map(([id, enemy]) => [id, enemy.name])),
};
for (const [id, info] of Object.entries({ ...skills, ...enemySkills })) {
  if (info.native) continue;
  translations[id] = info.name;
  translations[id + "_info"] = info.effect;
}
for (const id of Object.keys(tactics)) {
  translations["sh_" + id] = tactics[id].name;
  translations["sh_" + id + "_info"] = tactics[id].effect;
}

const bonusSlash = {
  mod: {
    cardUsable(card, player, count) {
      if (isSha(card)) return count + 1;
    },
  },
};

const blade = {
  trigger: { source: "damageBegin1" },
  forced: true,
  filter(event, player) {
    return !player.storage.sh_firstBlade && isSha(event.card);
  },
  async content(event, trigger, player) {
    player.storage.sh_firstBlade = true;
    trigger.num++;
  },
};

const extraDraw = {
  trigger: { player: "phaseDrawBegin2" },
  forced: true,
  filter(event, player) {
    return !event.numFixed && !player.storage.sh_drawn;
  },
  async content(event, trigger, player) {
    player.storage.sh_drawn = true;
    trigger.num++;
  },
};

const battleSkills = {
  sh_sweep: bonusSlash,
  sh_blade: blade,
  sh_guard: {
    trigger: { player: "damageBegin3" },
    forced: true,
    filter(event, player) {
      return !player.storage.sh_guard && event.num > 1;
    },
    async content(event, trigger, player) {
      player.storage.sh_guard = true;
      trigger.num--;
    },
  },
  sh_refill: {
    trigger: { player: "phaseJieshuBegin" },
    forced: true,
    filter: (event, player) => player.countCards("h") <= 1,
    async content(event, trigger, player) {
      await player.draw(1);
    },
  },
  sh_rally: {
    trigger: { player: "phaseZhunbeiBegin" },
    forced: true,
    filter: (event, player) => player.hp === 1,
    async content(event, trigger, player) {
      await player.draw(1);
    },
  },
  sh_reward: {
    trigger: { player: "useCardAfter" },
    usable: 1,
    forced: true,
    filter: (event) => get.type(event.card) === "trick",
    async content(event, trigger, player) {
      await player.draw(1);
    },
  },
  sh_endure: {
    trigger: { player: "damageEnd" },
    forced: true,
    filter: (event, player) => !player.storage.sh_endure,
    async content(event, trigger, player) {
      player.storage.sh_endure = true;
      await player.draw(2);
    },
  },
  sh_hidden: {
    mod: {
      cardUsable(card, player, count) {
        const battle = _status.shanhetuBattle;
        if (isSha(card)) return count + Math.max(0, battle.slots - battle.skills.length);
      },
    },
  },
  sh_double: bonusSlash,
  sh_opening: {
    ...blade,
    filter: (event, player) => !player.storage.shOpening && isSha(event.card) && event.player.side === false,
    async content(event, trigger, player) {
      player.storage.shOpening = true;
      trigger.num++;
    },
  },
  sh_weakness: {
    trigger: { source: "damageBegin1" }, forced: true, usable: 1,
    filter: (event) => isSha(event.card) && event.player.side === false && event.player.countCards("h") < event.player.hp,
    async content(event, trigger) { trigger.num++; },
  },
  sh_reach: {
    trigger: { source: "damageBegin1" }, forced: true,
    filter: (event, player) => isSha(event.card) && event.player.side === false && get.distance(player, event.player) > 1,
    async content(event, trigger) { trigger.num++; },
  },
  sh_fireline: {
    trigger: { source: "damageBegin1" }, forced: true, usable: 1,
    filter: (event) => Boolean(event.nature) && event.player.side === false,
    async content(event, trigger) { trigger.num++; },
  },
  sh_handplay: {
    trigger: { player: "useCardAfter" }, forced: true,
    filter: (event, player) => _status.currentPhase === player && player.getHistory("useCard").length === 4,
    async content(event, trigger, player) { await player.draw(2); },
  },
  sh_ghost: {
    trigger: { player: "phaseZhunbeiBegin" }, forced: true,
    filter: (event, player) => !player.storage.shGhost && game.hasPlayer((enemy) => !enemy.side && enemy.countCards("h")),
    async content(event, trigger, player) {
      player.storage.shGhost = true;
      const enemy = game.findPlayer((target) => !target.side && target.countCards("h"));
      const card = enemy?.getCards("h").randomGet();
      if (card) await player.gain(card, enemy, "giveAuto");
    },
  },
  sh_return: {
    trigger: { source: "dieAfter" }, forced: true,
    filter: (event) => event.player.side === false,
    async content(event, trigger, player) { await player.draw(2); },
  },
  sh_hoard: {
    trigger: { source: "damageBegin1" }, forced: true,
    filter: (event, player) => !player.storage.shHoard && _status.shanhetuBattle.coins >= 300 && isSha(event.card) && event.player.side === false,
    async content(event, trigger, player) {
      player.storage.shHoard = true;
      trigger.num++;
    },
  },
  sh_seal: {
    trigger: { player: "damageBegin3" }, forced: true,
    filter: (event, player) => event.num > 1 && !player.storage.shSeal,
    async content(event, trigger, player) {
      player.storage.shSeal = true;
      trigger.num--;
    },
  },
  sh_rage: {
    mark: true,
    marktext: "怒",
    intro: { content: "已进入狂暴。本场【杀】伤害+1。" },
    trigger: { player: "changeHp" },
    forced: true,
    filter(event, player) {
      return !player.storage.sh_rage && player.hp > 0 && player.hp * 2 <= player.maxHp;
    },
    async content(event, trigger, player) {
      player.storage.sh_rage = true;
      player.markSkill("sh_rage");
    },
    group: "sh_rage_damage",
    subSkill: {
      damage: {
        trigger: { source: "damageBegin1" },
        forced: true,
        filter: (event, player) => player.storage.sh_rage && isSha(event.card),
        async content(event, trigger) {
          trigger.num++;
        },
      },
    },
  },
  sh_strike: {
    trigger: { source: "damageEnd" },
    usable: 1,
    forced: true,
    filter: (event) => isSha(event.card),
    async content(event, trigger, player) {
      await player.draw(1);
    },
  },
  sh_supply: extraDraw,
  sh_ambush: extraDraw,
  sh_lingdong: {
    trigger: { player: "damageBegin4" },
    forced: true,
    filter: (event, player) => !player.storage.sh_lingdong,
    async content(event, trigger, player) {
      player.storage.sh_lingdong = true;
      const result = await player.judge((card) => get.color(card) === "red" ? 2 : -2).forResult();
      if (result.bool) trigger.cancel();
    },
  },
  sh_tide: {
    trigger: { player: "damageEnd" },
    forced: true,
    filter: (event, player) => !player.storage.sh_tide,
    async content(event, trigger, player) {
      player.storage.sh_tide = true;
      await player.draw(1);
    },
  },
  sh_mirror: {
    trigger: { target: "useCardToTargeted" },
    forced: true,
    filter(event, player) {
      return !player.storage.sh_mirror && event.player !== player && get.type(event.card) === "trick";
    },
    async content(event, trigger, player) {
      player.storage.sh_mirror = true;
      trigger.getParent().excluded.add(player);
    },
  },
  sh_foxveil: blade,
  sh_foxphase: {
    trigger: { player: "dieBefore" },
    forced: true,
    forceDie: true,
    filter: (event, player) => !player.storage.sh_foxphase,
    async content(event, trigger, player) {
      trigger.cancel();
      player.storage.sh_foxphase = true;
      player.hp = 4;
      player.update();
      game.log(player, "显出九尾真身");
      if (_status.shanhetuBattle.node === "fox-king" && game.me.isIn()) {
        const silenced = _status.shanhetuBattle.skills.slice(0, 2);
        if (silenced.length) {
          game.me.disableSkill("sh_sorrow", silenced);
          game.me.addTempSkill("sh_sorrow", { player: "phaseAfter" });
        }
      }
      await player.draw(2);
    },
  },
  sh_sorrow: {
    charlotte: true, mark: true, marktext: "泣",
    intro: { content: "九尾压制了前两格额外技能，到回合结束恢复。" },
    onremove(player) { player.enableSkill("sh_sorrow"); },
  },
  sh_rush: {
    trigger: { player: "phaseUseBegin" }, forced: true,
    filter: (event, player) => !player.storage.shRush && game.hasPlayer((target) => target.side && player.inRange(target)),
    async content(event, trigger, player) {
      player.storage.shRush = true;
      const target = game.findPlayer((other) => other.side && player.inRange(other));
      const attack = player.useCard({ name: "sha", isCard: true }, target, false);
      attack.addCount = false;
      await attack;
    },
  },
  sh_scales: {
    trigger: { player: "damageBegin3" }, forced: true,
    filter: (event, player) => !event.nature && event.num > 0 && player.storage.shScalesRound !== game.roundNumber,
    async content(event, trigger, player) {
      player.storage.shScalesRound = game.roundNumber;
      if (--trigger.num <= 0) trigger.cancel();
    },
  },
  sh_reflection: {
    trigger: { player: "damageEnd" }, forced: true,
    filter: (event, player) => event.source?.side && event.source.isIn() && player.storage.shReflectRound !== game.roundNumber,
    async content(event, trigger, player) {
      player.storage.shReflectRound = game.roundNumber;
      await trigger.source.loseHp();
    },
  },
  sh_mend: {
    trigger: { player: "phaseJieshuBegin" }, forced: true,
    filter: (event, player) => game.hasPlayer((target) => target !== player && target.side === player.side && target.isDamaged()),
    async content(event, trigger, player) {
      const target = game.findPlayer((other) => other !== player && other.side === player.side && other.isDamaged());
      if (target) await target.recover();
    },
  },
  sh_sever: {
    trigger: { player: "dieBefore" }, forced: true, forceDie: true,
    filter: (event, player) => !player.storage.shSever && !game.hasNature(event.getParent(), "fire"),
    async content(event, trigger, player) {
      trigger.cancel();
      player.storage.shSever = true;
      player.hp = 3;
      player.update();
    },
    group: "sh_sever_douse",
    subSkill: {
      douse: {
        trigger: { player: "damageBegin4" }, forced: true, popup: false,
        filter: (event, player) => !player.storage.shSever && game.hasNature(event, "fire"),
        async content(event, trigger, player) { player.storage.shSever = true; },
      },
    },
  },
  sh_poison: {
    trigger: { source: "damageEnd" }, forced: true, usable: 1,
    filter: (event) => event.player.side && event.player.countCards("h"),
    async content(event, trigger) { await trigger.player.chooseToDiscard("h", 1, true); },
  },
  sh_fog: {
    trigger: { global: "phaseUseBegin" }, forced: true,
    filter: (event, player) => event.player.side !== player.side && !event.player.hasSkill("sh_fog_limit"),
    async content(event, trigger) { trigger.player.addTempSkill("sh_fog_limit", { player: "phaseUseEnd" }); },
  },
  sh_fog_limit: {
    charlotte: true,
    mod: {
      cardEnabled(card, player) {
        if (get.type(card) === "trick" && player.hasHistory("useCard", (event) => get.type(event.card) === "trick")) return false;
      },
    },
  },
  sh_feather: {
    trigger: { player: "phaseZhunbeiBegin" }, forced: true,
    filter: () => game.hasPlayer((target) => target.side && target.countCards("h") >= 8),
    async content(event, trigger, player) {
      const target = game.findPlayer((other) => other.side && other.countCards("h") >= 8);
      if (target) await target.damage({ num: 1, source: player, nature: "fire", nocard: true });
    },
  },
  sh_rankdraw: {
    trigger: { player: "phaseDrawBegin2" }, forced: true, popup: false,
    filter: (event) => !event.numFixed,
    async content(event, trigger) { trigger.num++; },
  },
};

function buildPile(battle) {
  const base = [...standard.list, ...extra.list];
  const additions = national.list.filter((entry) => Object.hasOwn(nationalCards, entry[2]));
  const random = seededRandom(battle.seed ^ Math.imul(battle.turn + 11, 7919) ^ Math.imul(battle.attempt, 104729));
  return shuffle([...base, ...additions], random).map((entry) => entry.slice());
}

function send(type, payload) {
  window.parent.postMessage({ type: "shanhetu:" + type, ...payload }, location.origin);
}

function loadout(player, battle) {
  player.maxHp = battle.maxHp;
  player.hp = battle.hp;
  player.update();
  player.addSkill(battle.skills);
  for (const id of battle.tactics) {
    if (id === "hidden" && battle.skills.length >= battle.slots) continue;
    if (battleSkills["sh_" + id]) player.addSkill("sh_" + id);
  }
  if (battle.tactics.includes("rage") && player.hp * 2 <= player.maxHp) {
    player.storage.sh_rage = true;
    player.markSkill("sh_rage");
  }
}

async function addBattleSupplies(player, kit) {
  const cards = [];
  for (const id of kit) {
    const item = items[id];
    const card = game.createCard2(item.card ?? id, item.suit, item.number, item.nature);
    card.destroyed = "discardPile";
    if (item.slot) {
      await player.equip(card);
    } else {
      cards.push(card);
    }
  }
  if (cards.length) player.directgain(cards);
}

function result() {
  const battle = _status.shanhetuBattle;
  if (!battle || _status.shanhetuSettled) return;
  const won = game.me.isAlive() && !game.players.some((player) => player.side === false);
  if (game.me.isAlive() && !won) return;
  _status.shanhetuSettled = true;
  const hp = won ? Math.max(1, Math.min(game.me.hp, battle.maxHp)) : 0;
  send("result", { token: battle.token, won, hp });
  game.over(won);
}

export const type = "mode";
export default () => ({
  name: "shanhetu",
  translate: { ...nationalTexts, ...translations, sh_rankdraw: "难度增援", sh_rankdraw_info: "本关额外摸一张牌。" },
  character: { ...nationalCharacters, ...Object.fromEntries(Object.entries(enemies).map(([id, enemy]) =>
    [id, ["male", "qun", enemy.hp, enemy.skills, ["img:image/mode/boss/character/" + enemy.portrait + ".jpg"]]]
  )) },
  card: nationalCommandCards,
  skill: { ...nationalSkills, ...battleSkills },
  get: {
    ...pveGet,
    rawAttitude(from, to) {
      return from === to || from.side === to.side ? 10 : -10;
    },
  },
  game: {
    checkResult: result,
  },
  element: {
    content: pveContent,
    player: {
      ...pvePlayer,
      dieAfter() {
        game.checkResult();
      },
    },
  },
  async start(event) {
    let battle;
    try {
      battle = readBattle(sessionStorage.getItem(battleKey));
    } catch {
      battle = null;
    }
    if (!battle) {
      send("error", { message: "战斗记录已失效，请回地图重新进入。" });
      if (window.parent === window) location.replace("./shanhetu.html");
      return;
    }
    _status.shanhetuBattle = battle;
    _status.mode = "normal";
    _status.brawl = { orderedPile: true };
    lib.card.list = buildPile(battle);

    useRosterPortraits();
    game.prepareArena(1 + battle.enemies.length + Number(battle.ally));
    for (const player of game.players) player.getId();
    game.zhu = game.me;
    game.me.init(battle.hero);
    game.me.side = true;
    game.me.identity = "zhu";
    game.me.isZhu = true;
    game.me.setIdentity("zhu");
    game.me.identityShown = true;
    loadout(game.me, battle);

    const rank = difficultyOf(battle.rank);
    const opening = new Map([[game.me, 4 + Number(battle.tactics.includes("ready")) + 2 * Number(battle.tactics.includes("plenty"))]]);
    battle.enemies.forEach((enemy, index) => {
      const player = game.players[index + 1];
      player.init(enemy.id);
      player.side = false;
      player.identity = "fan";
      player.setIdentity("fan");
      player.identityShown = true;
      player.maxHp = enemy.hp + rank.health;
      player.hp = player.maxHp;
      if (rank.draw) player.addSkill("sh_rankdraw");
      player.update();
      opening.set(player, enemy.hand + rank.opening);
    });
    if (battle.ally) {
      const player = game.players.at(-1);
      player.init(companion(battle).id);
      player.side = true;
      player.identity = "zhong";
      player.setIdentity("zhong");
      player.identityShown = true;
      opening.set(player, 3);
    }
    lib.init.onfree();
    await event.trigger("gameStart");
    await game.gameDraw(game.me, (player) => opening.get(player) ?? 3);
    send("ready", { token: battle.token });
    await addBattleSupplies(game.me, battle.kit);
    game.phaseLoop(game.me);
  },
});
