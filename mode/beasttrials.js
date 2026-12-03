import { lib, game, ui, get, _status } from "../noname.js";
import standard from "../card/standard.js";
import extra from "../card/extra.js";
import national from "../card/guozhan.js";
import { difficulties, minions, nations, nextMove, rewards, stages } from "../trial/content.mjs";
import { createPile, readBattle, requestKey, rewardIds, stageOf, teamMax } from "../trial/trial.mjs";
import { nationalCharacters, nationalCommandCards, nationalSkills, nationalTexts, pveContent, pveGet, pvePlayer, useRosterPortraits } from "./pve-generals.js";

const channel = "beast-trials:";

function emit(type, detail) {
  window.parent.postMessage({ type: channel + type, ...detail }, location.origin);
}

function battleState() {
  return _status.beastTrial;
}

function intentOf(boss) {
  const { run, stage } = battleState();
  return nextMove(stage, boss.storage.btStep ?? 0, boss.storage.btPhase ?? 0, run.difficulty, boss.storage.btDoused);
}

function publishIntent(boss, last) {
  const state = battleState();
  if (!state?.ready || !boss.isAlive() || state.settled) return;
  if (last) state.last = last;
  emit("intent", {
    token: state.run.token,
    move: intentOf(boss),
    form: boss.storage.btPhase ? state.stage.secondName : state.stage.name,
    hp: Math.max(0, boss.hp),
    maxHp: boss.maxHp,
    last: state.last ?? "",
  });
}

function normalDamage(target, source, amount, nature) {
  const event = target.damage({ num: amount, source, nature, nocard: true });
  return event;
}

function virtualCard(source, target, name, power) {
  const use = source.useCard({ name, isCard: true }, target, false);
  use.addCount = false;
  if (power) use.baseDamage = power;
  return use;
}

async function useRedCard(target, prompt) {
  const choice = target.chooseToDiscard("h", 1, (card, player) => get.color(card, player) === "red");
  choice.set("prompt", prompt);
  choice.set("ai", (card) => 12 - get.value(card));
  const result = await choice.forResult();
  return result.bool;
}

function clearShell(boss) {
  delete boss.storage.btShell;
  boss.unmarkSkill("bt_shell");
}

async function unleash(boss, move) {
  const state = battleState();
  const squad = state.squad.filter((player) => player.isIn());
  if (!squad.length) return "";
  const leastHp = squad.slice().sort((left, right) => left.hp - right.hp);
  const weak = leastHp[0];
  const tank = leastHp.at(-1);
  const linked = squad.find((player) => player.isLinked());
  const hand = squad.slice().sort((left, right) => right.countCards("h") - left.countCards("h"))[0];
  const armor = squad.slice().sort((left, right) => right.countCards("e") - left.countCards("e"))[0];
  switch (move.id) {
    case "cloud":
      for (const player of squad.filter((target) => !target.isLinked()).slice(0, 2)) await player.link(true);
      break;
    case "thunder":
      if (linked) await normalDamage(linked, boss, move.power, "thunder");
      else await boss.draw(1);
      break;
    case "flames":
      if (!await useRedCard(hand, "流火将至，弃一张红色手牌避开伤害？")) {
        await normalDamage(hand, boss, move.power, "fire");
      }
      break;
    case "pounce":
      await virtualCard(boss, weak, "sha", move.power);
      break;
    case "shell":
      boss.storage.btShell = true;
      boss.markSkill("bt_shell");
      break;
    case "tide":
      clearShell(boss);
      await virtualCard(boss, armor, "shuiyanqijunx");
      break;
    case "night":
    case "roar":
      if (move.tempered) {
        delete boss.storage.btDoused;
        game.log(boss, "被火光压制，招式取消");
        return move.name + "被火伤压制";
      }
      for (const target of move.id === "roar" ? squad : [weak]) {
        if (!target.isIn()) continue;
        if (await useRedCard(target, move.name + "将至，弃一张红色手牌放爆竹？")) {
          game.log(target, "放响爆竹，挡下", move.name);
        } else {
          await normalDamage(target, boss, move.power);
        }
      }
      break;
    case "blind":
      if (hand.countCards("h")) await boss.discardPlayerCard(hand, "h", true);
      await boss.draw(1);
      break;
    case "smash":
      await normalDamage(tank, boss, move.power);
      break;
    case "duel":
      await virtualCard(boss, weak, "juedou");
      break;
    case "rally":
      for (const target of [boss, ...state.minions.filter((player) => player.isIn())]) await target.draw(1);
      break;
    case "sunder":
      if (armor.countCards("he")) await boss.discardPlayerCard(armor, armor.countCards("e") ? "e" : "h", true);
      break;
    case "devour":
      if (hand.countCards("h")) {
        await boss.gainPlayerCard(hand, "h", true);
      } else {
        await hand.loseHp();
        if (boss.isDamaged()) await boss.recover();
      }
      break;
    case "assault":
      await virtualCard(boss, game.players.filter((player) => player !== boss && player.isIn()), "nanman");
      break;
    case "inferno":
      await normalDamage(linked ?? tank, boss, move.power, "fire");
      break;
    case "repair": {
      const wounded = state.minions.find((player) => player.isIn() && player.isDamaged());
      if (wounded) await wounded.recover();
      else await boss.draw(1);
      break;
    }
    case "preen":
    case "prowl":
    case "sniff":
    case "embers":
      await boss.draw(1);
      break;
  }
  return "已发动" + move.name;
}

const skills = {
  bt_move: {
    trigger: { player: "phaseZhunbeiBegin" },
    forced: true,
    popup: false,
    async content(event, trigger, player) {
      const previous = player.storage.btPhase;
      const move = intentOf(player);
      game.log(player, "发动了", "【" + move.name + "】");
      const last = await unleash(player, move);
      if (player.storage.btPhase === previous) player.storage.btStep = (player.storage.btStep ?? 0) + 1;
      publishIntent(player, last);
    },
  },
  bt_bossdraw: {
    trigger: { player: "phaseDrawBegin2" },
    forced: true,
    popup: false,
    filter: (event) => !event.numFixed,
    async content(event, trigger) {
      trigger.num = Math.min(trigger.num, difficulties[battleState().run.difficulty].draw);
    },
  },
  bt_vitals: {
    trigger: { player: "changeHp" },
    forced: true,
    popup: false,
    async content(event, trigger, player) {
      publishIntent(player);
    },
  },
  bt_shell: {
    marktext: "甲",
    intro: { content: "下一次普通伤害减 1。属性伤害直接破甲。" },
    trigger: { player: "damageBegin3" },
    forced: true,
    filter: (event, player) => Boolean(player.storage.btShell),
    async content(event, trigger, player) {
      clearShell(player);
      if (trigger.nature) {
        publishIntent(player, "属性伤害击破背甲");
      } else {
        trigger.num--;
        if (trigger.num <= 0) trigger.cancel();
        publishIntent(player, "背甲抵消了 1 点普通伤害");
      }
    },
  },
  bt_fire: {
    trigger: { player: "damageEnd" },
    forced: true,
    popup: false,
    filter(event, player) {
      return !player.storage.btDoused && event.source?.side === true && game.hasNature(event, "fire");
    },
    async content(event, trigger, player) {
      player.storage.btDoused = true;
      publishIntent(player, "火伤压住了年兽下一次攻击招式");
    },
  },
  bt_rage: {
    trigger: { player: "dieBefore" },
    forced: true,
    forceDie: true,
    filter: (event, player) => !player.storage.btPhase,
    async content(event, trigger, player) {
      trigger.cancel();
      const { run, stage } = battleState();
      player.storage.btPhase = 1;
      player.storage.btStep = 0;
      player.maxHp = stage.secondHp + Number(difficulties[run.difficulty].stronger);
      player.hp = player.maxHp;
      if (stage.secondPortrait) player.node.avatar.setBackgroundImage("image/mode/boss/character/" + stage.secondPortrait + ".jpg");
      player.update();
      if (player.isLinked()) await player.link(false);
      game.log(player, "化为", stage.secondName);
      publishIntent(player, "进入" + stage.secondName + "形态，招式循环重置");
    },
  },
  bt_edge: {
    trigger: { source: "damageBegin1" },
    forced: true,
    filter: (event, player) => !player.storage.btEdgeUsed && event.player === battleState().boss,
    async content(event, trigger, player) {
      player.storage.btEdgeUsed = true;
      trigger.num++;
    },
  },
  bt_guard: {
    trigger: { player: "damageBegin3" },
    forced: true,
    filter: (event, player) => !player.storage.btGuardUsed && event.num > 0,
    async content(event, trigger, player) {
      player.storage.btGuardUsed = true;
      trigger.num--;
      if (trigger.num <= 0) trigger.cancel();
    },
  },
  bt_resolve: {
    trigger: { player: "phaseDrawBegin2" }, forced: true,
    filter: (event, player) => !event.numFixed && !player.storage.btResolveUsed,
    async content(event, trigger, player) {
      player.storage.btResolveUsed = true;
      trigger.num += 2;
    },
  },
  bt_scout_attack: {
    trigger: { player: "phaseUseBegin" }, forced: true,
    filter: (event, player) => !player.storage.btScoutUsed && battleState().squad.some((target) => target.isIn()),
    async content(event, trigger, player) {
      player.storage.btScoutUsed = true;
      const target = battleState().squad.find((other) => other.isIn() && player.inRange(other));
      if (target) await virtualCard(player, target, "sha", 1);
    },
  },
  bt_ember_burst: {
    trigger: { player: "die" }, forced: true, forceDie: true,
    filter: (event) => event.source?.side === true && event.source.isIn(),
    async content(event, trigger, player) {
      await normalDamage(trigger.source, player, 1, "fire");
    },
  },
  bt_ward_shield: {
    trigger: { global: "damageBegin3" }, forced: true,
    filter(event, player) {
      return event.player === battleState().boss && event.num > 0 && player.storage.btWardRound !== (game.roundNumber ?? 0);
    },
    async content(event, trigger, player) {
      player.storage.btWardRound = game.roundNumber ?? 0;
      if (--trigger.num <= 0) trigger.cancel();
      publishIntent(battleState().boss, "守阵石替首领挡下 1 点伤害");
    },
  },
  bt_heal_boss: {
    trigger: { player: "phaseJieshuBegin" }, forced: true,
    filter: () => battleState().boss.isIn() && battleState().boss.isDamaged(),
    async content() {
      await battleState().boss.recover();
    },
  },
  bt_hunter_strike: {
    trigger: { source: "damageBegin1" }, forced: true, usable: 1,
    filter: (event) => event.card?.name === "sha" && event.player.side === true && event.player.countCards("h") < 2,
    async content(event, trigger) {
      trigger.num++;
    },
  },
  bt_zhuyin_aid: {
    trigger: { player: "phaseZhunbeiBegin" }, forced: true,
    filter: () => battleState().boss.isIn() && battleState().boss.countCards("h") < 3,
    async content() {
      await battleState().boss.draw(1);
    },
  },
  bt_servant_aid: {
    trigger: { source: "damageEnd" }, forced: true,
    filter: (event) => event.card?.name === "sha" && event.player.side === true && battleState().boss.isIn(),
    async content() {
      await battleState().boss.draw(1);
    },
  },
};

const translations = {
  beasttrials: "神兽试炼", zhu: "锋", zhu2: "先锋", zhong: "中", zhong2: "中坚",
  nei: "将", nei2: "大将", fan: "兽", fan2: "神兽", minion: "从", minion2: "随从",
  bt_move: "首领招式", bt_move_info: "首领在准备阶段发动面板预告的招式。",
  bt_bossdraw: "神兽", bt_bossdraw_info: "普通难度摸牌阶段至多摸一张，困难难度至多摸两张。",
  bt_shell: "背甲", bt_shell_info: "下一次普通伤害减 1，属性伤害直接破甲。",
  bt_fire: "惧火", bt_fire_info: "挑战者每次造成火焰伤害后，压住下一次夜袭或怒吼。",
  bt_rage: "暴怒", bt_rage_info: "首次阵亡时进入第二形态，恢复体力并更换招式循环。",
  bt_edge: "锋刃", bt_edge_info: rewards.edge.detail, bt_guard: "护符", bt_guard_info: rewards.guard.detail,
  bt_resolve: rewards.resolve.name, bt_resolve_info: rewards.resolve.detail,
  ...Object.fromEntries(stages.map((stage) => [stage.id, stage.name])),
};

const enemyCharacters = Object.fromEntries(stages.map((stage) => {
  const skillList = ["bt_move", "bt_bossdraw", "bt_vitals"];
  if (stage.moves.includes("shell")) skillList.push("bt_shell");
  if (stage.id === "bt_nian") skillList.push("bt_fire");
  if (stage.secondHp) skillList.push("bt_rage");
  return [stage.id, ["male", "qun", stage.hp, skillList, ["img:image/mode/boss/character/" + stage.portrait + ".jpg"]]];
}));
for (const [id, minion] of Object.entries(minions)) {
  enemyCharacters[id] = ["male", "qun", minion.hp, [minion.skill], ["img:image/mode/boss/character/" + minion.portrait + ".jpg"]];
  translations[id] = minion.name;
  translations[minion.skill] = minion.name;
  translations[minion.skill + "_info"] = minion.detail;
}

function makeSupply(details) {
  const [suit, number, name, nature] = details;
  const card = game.createCard2(name, suit, number, nature);
  card.destroyed = "discardPile";
  return card;
}

async function applyCarriedGear(player, carried, chapterSupply) {
  const gifts = {
    pouch: ["heart", 5, "tao"], shot: ["spade", 7, "sha", "thunder"], refresh: ["heart", 9, "shan"],
    chain: ["club", 10, "tiesuo"], spirit: ["heart", 1, "wuxie"],
  };
  const supplies = carried.filter((id) => gifts[id]).map((id) => gifts[id]);
  if (chapterSupply) supplies.push(chapterSupply);
  player.directgain(supplies.map(makeSupply));
  for (const id of carried) {
    if (rewards[id].card) await player.equip(makeSupply(rewards[id].card));
  }
}

function checkResult() {
  const state = battleState();
  if (!state || state.settled) return;
  const alive = state.squad.filter((player) => player.isIn());
  const won = alive.length > 0 && state.boss.isDead();
  if (!won && alive.length) {
    if (game.me.isDead()) game.swapPlayer(alive[0]);
    return;
  }
  state.settled = true;
  const health = state.squad.map((player, seat) => player.isDead() ? 0 : Math.max(1, Math.min(player.hp, teamMax(state.run, seat))));
  emit("result", { token: state.run.token, won, health });
  game.over(won);
}

export const type = "mode";
export default () => ({
  name: "beasttrials",
  translate: { ...nationalTexts, ...translations },
  character: { ...nationalCharacters, ...enemyCharacters },
  card: nationalCommandCards,
  skill: { ...nationalSkills, ...skills },
  get: {
    ...pveGet,
    rawAttitude(from, to) {
      return from === to || from.side === to.side ? 10 : -10;
    },
  },
  game: { checkResult },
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
    let run;
    try {
      run = readBattle(sessionStorage.getItem(requestKey));
    } catch {
      run = null;
    }
    if (!run) {
      emit("error", { message: "对局记录已失效，请回试炼页重新进入。" });
      if (window.parent === window) location.replace("./shenshou.html");
      return;
    }
    const stage = stageOf(run);
    const difficulty = difficulties[run.difficulty];
    _status.mode = "normal";
    _status.brawl = { orderedPile: true };
    lib.card.list = createPile(standard.list, extra.list, national.list, run, nations);

    useRosterPortraits();
    const carried = run.team.map((id, seat) => rewardIds(run, seat));
    const positions = [
      { hero: 0 }, { minion: stage.minions[0] }, { hero: 1 }, { boss: true }, { hero: 2 },
    ];
    for (const id of stage.minions.slice(1)) positions.push({ minion: id });
    game.prepareArena(positions.length);
    game.zhu = game.me;
    const opening = new Map();
    const state = { run, stage, boss: null, squad: [], minions: [], ready: false, settled: false };
    _status.beastTrial = state;
    const identities = ["zhu", "zhong", "nei"];

    positions.forEach((seat, index) => {
      const player = game.players[index];
      const allied = Number.isInteger(seat.hero);
      const unit = seat.boss ? stage : minions[seat.minion];
      const id = allied ? run.team[seat.hero] : seat.boss ? stage.id : seat.minion;
      player.getId();
      player.init(id);
      player.side = allied;
      player.identity = allied ? identities[seat.hero] : seat.boss ? "fan" : "minion";
      player.isZhu = seat.hero === 0;
      player.setIdentity(player.identity);
      player.identityShown = true;
      if (allied) {
        state.squad[seat.hero] = player;
        player.maxHp = teamMax(run, seat.hero);
        player.hp = run.health[seat.hero];
        const loot = carried[seat.hero];
        for (const effect of ["edge", "guard", "resolve"]) {
          if (loot.includes(effect)) player.addSkill("bt_" + effect);
        }
        opening.set(player, difficulty.startingHand + Number(loot.includes("drum")));
      } else {
        player.maxHp = unit.hp + (seat.boss ? difficulty.extraHp : Number(run.difficulty === "nightmare"));
        player.hp = player.maxHp;
        if (seat.boss) state.boss = player;
        else state.minions.push(player);
        opening.set(player, unit.hand + (seat.boss ? difficulty.enemyCards : 0));
      }
      player.update();
    });

    lib.init.onfree();
    await event.trigger("gameStart");
    await game.gameDraw(game.me, (target) => opening.get(target));
    state.ready = true;
    emit("ready", { token: run.token });
    publishIntent(state.boss);
    for (const [seat, member] of state.squad.entries()) {
      await applyCarriedGear(member, carried[seat], seat === 0 ? stage.supply : null);
    }
    game.phaseLoop(game.me);
  },
});
