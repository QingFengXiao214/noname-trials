import { lib, game, ui, get, _status } from "../noname.js";
import standard from "../card/standard.js";
import extra from "../card/extra.js";
import national from "../card/guozhan.js";
import { difficulties, heroes, nations, nextMove, rewards, stages } from "../trial/content.mjs";
import { createPile, readBattle, requestKey } from "../trial/trial.mjs";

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
    form: boss.storage.btPhase ? "暴怒年兽" : state.stage.name,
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
  const hero = game.me;
  switch (move.id) {
    case "cloud":
      if (!hero.isLinked()) await hero.link(true);
      break;
    case "thunder":
      if (hero.isLinked()) await normalDamage(hero, boss, move.power, "thunder");
      else await boss.draw(1);
      break;
    case "flames":
      if (!await useRedCard(hero, "流火将至，弃一张红色手牌避开伤害？")) {
        await normalDamage(hero, boss, move.power, "fire");
      }
      break;
    case "pounce":
      await virtualCard(boss, hero, "sha", move.power);
      break;
    case "shell":
      boss.storage.btShell = true;
      boss.markSkill("bt_shell");
      break;
    case "tide":
      clearShell(boss);
      await virtualCard(boss, hero, "shuiyanqijunx");
      break;
    case "night":
    case "roar":
      if (move.tempered) {
        delete boss.storage.btDoused;
        game.log(boss, "被火光压制，招式取消");
        return move.name + "被火伤压制";
      }
      if (await useRedCard(hero, move.name + "将至，弃一张红色手牌放爆竹？")) {
        game.log(hero, "放响爆竹，挡下", move.name);
        return "爆竹挡下" + move.name;
      }
      await normalDamage(hero, boss, move.power);
      break;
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
      return !player.storage.btDoused && event.source === game.me && game.hasNature(event, "fire");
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
      player.node.avatar.setBackgroundImage("image/mode/boss/character/boss_nianshou_baonu.jpg");
      player.update();
      if (player.isLinked()) await player.link(false);
      game.log(player, "进入暴怒");
      publishIntent(player, "年兽进入暴怒，招式循环重置");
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
};

const translations = {
  beasttrials: "神兽试炼", zhu: "侠", zhu2: "挑战者", fan: "兽", fan2: "神兽",
  bt_move: "首领招式", bt_move_info: "首领在准备阶段发动面板预告的招式。",
  bt_bossdraw: "神兽", bt_bossdraw_info: "普通难度摸牌阶段至多摸一张，困难难度至多摸两张。",
  bt_shell: "背甲", bt_shell_info: "下一次普通伤害减 1，属性伤害直接破甲。",
  bt_fire: "惧火", bt_fire_info: "挑战者每次造成火焰伤害后，压住下一次夜袭或怒吼。",
  bt_rage: "暴怒", bt_rage_info: "首次阵亡时进入第二形态，恢复体力并更换招式循环。",
  bt_edge: "锋刃", bt_edge_info: rewards.edge.detail, bt_guard: "护符", bt_guard_info: rewards.guard.detail,
  ...Object.fromEntries(stages.map((stage) => [stage.id, stage.name])),
};

const enemyCharacters = Object.fromEntries(stages.map((stage) => {
  const skillList = ["bt_move", "bt_bossdraw", "bt_vitals"];
  if (stage.id === "bt_xuanwu") skillList.push("bt_shell");
  if (stage.id === "bt_nian") skillList.push("bt_fire", "bt_rage");
  return [stage.id, ["male", "qun", stage.hp, skillList, ["img:image/mode/boss/character/" + stage.portrait + ".jpg"]]];
}));

function makeSupply(details) {
  const [suit, number, name, nature] = details;
  const card = game.createCard2(name, suit, number, nature);
  card.destroyed = "discardPile";
  return card;
}

async function applyCarriedGear(player, run, stage) {
  const supplies = [stage.supply];
  if (run.carried.includes("pouch")) supplies.push(["heart", 5, "tao"]);
  if (run.carried.includes("shot")) supplies.push(["spade", 7, "sha", "thunder"]);
  if (run.carried.includes("refresh")) supplies.push(["heart", 9, "shan"]);
  player.directgain(supplies.map(makeSupply));
  for (const id of run.carried) {
    if (rewards[id].card) await player.equip(makeSupply(rewards[id].card));
  }
}

function checkResult() {
  const state = battleState();
  if (!state || state.settled) return;
  const won = game.me.isAlive() && state.boss.isDead();
  if (!won && game.me.isAlive()) return;
  state.settled = true;
  emit("result", { token: state.run.token, won });
  game.over(won);
}

export const type = "mode";
export default () => ({
  name: "beasttrials",
  translate: translations,
  character: enemyCharacters,
  skill: skills,
  get: {
    rawAttitude(from, to) {
      return from === to || from.side === to.side ? 10 : -10;
    },
  },
  game: { checkResult },
  element: {
    player: {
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
    const stage = stages[run.stage];
    const difficulty = difficulties[run.difficulty];
    _status.mode = "normal";
    _status.brawl = { orderedPile: true };
    lib.card.list = createPile(standard.list, extra.list, national.list, run, nations);

    game.prepareArena(2);
    const player = game.me;
    const boss = game.players.find((entry) => entry !== player);
    player.getId();
    boss.getId();
    _status.beastTrial = { run, stage, boss, ready: false, settled: false };
    game.zhu = player;
    player.init(run.hero);
    player.side = true;
    player.identity = "zhu";
    player.isZhu = true;
    player.setIdentity("zhu");
    player.identityShown = true;
    player.maxHp = heroes[run.hero].hp + Number(run.carried.includes("tonic"));
    player.hp = player.maxHp;
    player.update();
    for (const id of ["edge", "guard"]) {
      if (run.carried.includes(id)) player.addSkill("bt_" + id);
    }

    boss.init(stage.id);
    boss.side = false;
    boss.identity = "fan";
    boss.setIdentity("fan");
    boss.identityShown = true;
    boss.maxHp = stage.hp + difficulty.extraHp;
    boss.hp = boss.maxHp;
    boss.update();

    lib.init.onfree();
    await event.trigger("gameStart");
    await game.gameDraw(player, (target) => target === player
      ? difficulty.startingHand + Number(run.carried.includes("drum"))
      : stage.hand + difficulty.enemyCards);
    battleState().ready = true;
    emit("ready", { token: run.token });
    publishIntent(boss);
    await applyCarriedGear(player, run, stage);
    game.phaseLoop(player);
  },
});
