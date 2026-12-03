import { lib, game, ui, get, _status } from "../noname.js";
import standard from "../card/standard.js";
import extra from "../card/extra.js";
import national from "../card/guozhan.js";
import { ally, enemies, items, nationalCards, skills, tactics } from "../shanhetu/content.mjs";
import { battleKey, readBattle, seededRandom, shuffle } from "../shanhetu/campaign.mjs";

const isSha = (card) => card?.name === "sha";
const enemySkills = {
  sh_ambush: { name: "伏击", effect: "每场首个摸牌阶段额外摸一张牌。" },
  sh_lingdong: { name: "灵动", effect: "每场首次即将受到伤害时判定，若为红色，取消此伤害。" },
  sh_tide: { name: "回潮", effect: "每场首次受到伤害后摸一张牌。" },
  sh_mirror: { name: "镜花", effect: "每场首次成为其他角色使用的普通锦囊的目标时，此牌对你无效。" },
  sh_foxveil: { name: "狐火", effect: "每场首次用【杀】造成伤害时，此伤害增加一点。" },
  sh_foxphase: { name: "九尾", effect: "首次即将阵亡时，取消之，将体力回复至四点，摸两张牌。" },
};

const translations = {
  shanhetu: "山河图·妖", zhu: "征", fan: "妖", zhong: "友",
  zhu2: "征行", fan2: "妖方", zhong2: "同伴",
  ...Object.fromEntries(Object.entries(enemies).map(([id, enemy]) => [id, enemy.name])),
};
for (const [id, info] of Object.entries({ ...skills, ...enemySkills })) {
  translations[id] = info.name;
  translations[id + "_info"] = info.effect;
}
for (const id of ["endure", "hidden", "rage", "strike", "supply"]) {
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
  sh_hidden: bonusSlash,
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
      await player.draw(2);
    },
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
    const card = game.createCard2(id, item.suit, item.number);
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
  translate: translations,
  character: Object.fromEntries(Object.entries(enemies).map(([id, enemy]) =>
    [id, ["male", "qun", enemy.hp, enemy.skills, ["img:image/mode/boss/character/" + enemy.portrait + ".jpg"]]]
  )),
  skill: battleSkills,
  get: {
    rawAttitude(from, to) {
      return from === to || from.side === to.side ? 10 : -10;
    },
  },
  game: {
    checkResult: result,
  },
  element: {
    player: {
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

    game.prepareArena(1 + battle.enemies.length + Number(battle.ally));
    game.zhu = game.me;
    game.me.init(battle.hero);
    game.me.side = true;
    game.me.identity = "zhu";
    game.me.isZhu = true;
    game.me.setIdentity("zhu");
    game.me.identityShown = true;
    loadout(game.me, battle);

    const opening = new Map([[game.me, 4 + Number(battle.tactics.includes("ready"))]]);
    battle.enemies.forEach((enemy, index) => {
      const player = game.players[index + 1];
      player.init(enemy.id);
      player.side = false;
      player.identity = "fan";
      player.setIdentity("fan");
      player.identityShown = true;
      opening.set(player, enemy.hand);
    });
    if (battle.ally) {
      const player = game.players.at(-1);
      player.init(ally.id);
      player.side = true;
      player.identity = "zhong";
      player.setIdentity("zhong");
      player.identityShown = true;
      opening.set(player, 3);
    }
    for (const player of game.players) player.getId();

    lib.init.onfree();
    await event.trigger("gameStart");
    await game.gameDraw(game.me, (player) => opening.get(player) ?? 3);
    send("ready", { token: battle.token });
    await addBattleSupplies(game.me, battle.kit);
    game.phaseLoop(game.me);
  },
});
