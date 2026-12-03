import { ally, chapters, encounters, enemies, events, heroes, items, skills, tactics } from "./content.mjs";

export const storageKey = "noname-shanhetu.profile";
export const battleKey = "noname-shanhetu.battle";
const schema = 1;
const heroIds = heroes.map((hero) => hero.id);
const paidTactics = Object.keys(tactics).filter((id) => Object.hasOwn(tactics[id], "cost"));

export function createProfile() {
  return { schema, books: 0, unlocked: ["ready"], completed: 0, victories: 0, run: null };
}

export function randomSeed() {
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffle(values, random) {
  const shuffled = values.slice();
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

export function currentNodes(run) {
  return chapters[run.chapter]?.columns[run.step] ?? [];
}

export function beginRun(profile, heroId, selected, seed = randomSeed()) {
  if (profile.run || !heroIds.includes(heroId) || !profile.unlocked.includes(selected)) return false;
  const hero = heroes.find((entry) => entry.id === heroId);
  const inherited = shuffle(Object.keys(skills), seededRandom(seed))[0];
  profile.run = {
    seed, hero: heroId, initial: selected, chapter: 0, step: 0, coins: 0, hp: hero.hp, maxHp: hero.hp,
    slots: 2, skills: selected === "inheritance" ? [inherited] : [],
    tactics: [selected], kit: [], ally: false, route: [], pending: null, outcome: null,
  };
  return true;
}

export function unlockTactic(profile, id) {
  const tactic = Object.hasOwn(tactics, id) ? tactics[id] : null;
  if (!tactic?.cost || profile.unlocked.includes(id) || profile.books < tactic.cost) return false;
  if (tactic.requires && !profile.unlocked.includes(tactic.requires)) return false;
  profile.books -= tactic.cost;
  profile.unlocked.push(id);
  return true;
}

export function chooseNode(run, id) {
  if (!run || run.outcome || run.pending) return false;
  const node = currentNodes(run).find((entry) => entry.id === id);
  if (!node) return false;
  run.pending = { id, state: node.enemies ? "battle" : node.kind, attempt: 0, bought: [], choices: [] };
  return true;
}

function battleToken(run) {
  return [run.seed, run.pending.id, run.pending.attempt].join("-");
}

export function makeBattle(run) {
  if (run?.pending?.state !== "battle") return null;
  const node = encounters[run.pending.id];
  return {
    token: battleToken(run), seed: run.seed, attempt: run.pending.attempt, turn: run.route.length,
    hero: run.hero, node: node.id, hp: run.hp, maxHp: run.maxHp, slots: run.slots,
    skills: run.skills.slice(), tactics: run.tactics.slice(), kit: run.kit.slice(), ally: run.ally,
    chapter: run.chapter,
  };
}

export function readBattle(raw) {
  const value = JSON.parse(raw ?? "null");
  const node = value && Object.hasOwn(encounters, value.node) && encounters[value.node];
  if (!node?.enemies || !heroIds.includes(value.hero) || !isUInt(value.seed, 4294967295)
      || !isUInt(value.attempt, 99999) || !isUInt(value.turn, 24) || !isUInt(value.chapter, 2)
      || !isUInt(value.hp, 12) || value.hp < 1 || !isUInt(value.maxHp, 12) || value.maxHp < value.hp
      || !isUInt(value.slots, 4) || value.slots < 2 || !validList(value.skills, Object.keys(skills), value.slots)
      || !validList(value.tactics, Object.keys(tactics), 8) || !validList(value.kit, Object.keys(items), 8)
      || typeof value.ally !== "boolean" || value.token !== [value.seed, value.node, value.attempt].join("-")) {
    return null;
  }
  return { ...value, enemies: node.enemies.map((id) => ({ id, ...enemies[id] })) };
}

function nextNode(run) {
  run.route.push(run.pending.id);
  run.pending = null;
  run.step++;
  if (run.step < chapters[run.chapter].columns.length) return;
  run.chapter++;
  run.step = 0;
  if (run.chapter < chapters.length) run.hp = Math.min(run.maxHp, run.hp + 1);
}

function finishRun(profile, victory) {
  const run = profile.run;
  if (!run || run.outcome) return false;
  const books = victory ? 10 : 2 * run.chapter;
  run.outcome = { victory, books };
  run.pending = null;
  profile.books += books;
  profile.completed++;
  if (victory) profile.victories++;
  return true;
}

export function settleBattle(profile, result) {
  const run = profile.run;
  if (run?.pending?.state !== "battle" || result.token !== battleToken(run) || typeof result.won !== "boolean") return false;
  if (!result.won) {
    run.pending.state = "lost";
    return true;
  }
  if (!isUInt(result.hp, run.maxHp) || result.hp < 1) return false;
  const node = encounters[run.pending.id];
  run.hp = result.hp;
  run.coins += node.coins;
  if (node.reward) {
    run.pending.state = "reward";
    run.pending.choices = rewardOptions(run, node.reward);
  } else {
    nextNode(run);
    if (run.chapter === chapters.length) finishRun(profile, true);
  }
  return true;
}

function rewardOptions(run, type) {
  const gear = ["baiyin", "huxinjing", "guding", "zhuque"];
  if (run.chapter >= 1) gear.push("taigongyinfu", "tianjitu");
  const choices = {
    skill: Object.keys(skills).filter((id) => !run.skills.includes(id)),
    tactic: ["endure", "hidden", "rage", "strike", "supply", "vitality"].filter((id) => !run.tactics.includes(id)),
    gear: gear.filter((id) => !run.kit.includes(id)),
  }[type];
  return shuffle(choices, seededRandom(run.seed ^ Math.imul(run.route.length + 7, 123457))).slice(0, 3);
}

function addSkill(run, id, replaced) {
  if (run.skills.includes(id)) return false;
  if (run.skills.length < run.slots) {
    run.skills.push(id);
    return true;
  }
  const index = run.skills.indexOf(replaced);
  if (index < 0) return false;
  run.skills[index] = id;
  return true;
}

function addTactic(run, id) {
  if (run.tactics.includes(id)) return false;
  run.tactics.push(id);
  if (id === "vitality") {
    run.maxHp++;
    run.hp++;
  }
  return true;
}

function acquire(run, id) {
  if (run.kit.includes(id)) return false;
  const item = items[id];
  if (item.slot) run.kit = run.kit.filter((owned) => items[owned].slot !== item.slot);
  run.kit.push(id);
  return true;
}

export function takeReward(run, id, replaced) {
  if (run?.pending?.state !== "reward") return false;
  const node = encounters[run.pending.id];
  if (id === "coins") {
    run.coins += 70;
  } else {
    if (!run.pending.choices.includes(id)) return false;
    if (node.reward === "skill" && !addSkill(run, id, replaced)) return false;
    if (node.reward === "tactic" && !addTactic(run, id)) return false;
    if (node.reward === "gear" && !acquire(run, id)) return false;
  }
  nextNode(run);
  return true;
}

export function takeEventChoice(run, index, replaced) {
  if (run?.pending?.state !== "event") return false;
  const node = encounters[run.pending.id];
  const grant = events[node.event].choices[index]?.grant;
  if (!grant) return false;
  if (grant.skill && !run.skills.includes(grant.skill) && !addSkill(run, grant.skill, replaced)) return false;
  if (grant.tactic && !run.tactics.includes(grant.tactic)) addTactic(run, grant.tactic);
  if (grant.item && !run.kit.includes(grant.item)) acquire(run, grant.item);
  if (grant.ally) run.ally = true;
  run.coins += grant.coins ?? 0;
  run.hp = Math.min(run.maxHp, run.hp + (grant.hp ?? 0));
  nextNode(run);
  return true;
}

export function purchase(run, id) {
  if (run?.pending?.state !== "shop" || !encounters[run.pending.id].stock.includes(id)
      || run.pending.bought.includes(id) || run.kit.includes(id) || run.coins < items[id].price) return false;
  acquire(run, id);
  run.coins -= items[id].price;
  run.pending.bought.push(id);
  return true;
}

export function leaveShop(run) {
  if (run?.pending?.state !== "shop") return false;
  nextNode(run);
  return true;
}

export function useCamp(run, action) {
  if (run?.pending?.state !== "camp") return false;
  if (action === "heal") {
    run.hp = Math.min(run.maxHp, run.hp + 3);
  } else if (action === "slot" && run.slots < 4) {
    run.slots++;
  } else {
    return false;
  }
  nextNode(run);
  return true;
}

export function retryBattle(run) {
  if (run?.pending?.state !== "lost" || run.pending.attempt >= 99999) return false;
  run.pending.attempt++;
  run.pending.state = "battle";
  return true;
}

export function endRun(profile) {
  return finishRun(profile, false);
}

export function retireRun(profile) {
  if (!profile.run?.outcome) return false;
  profile.run = null;
  return true;
}

function isUInt(value, max) {
  return Number.isSafeInteger(value) && value >= 0 && value <= max;
}

function validList(value, options, max = options.length) {
  return Array.isArray(value) && value.length <= max && new Set(value).size === value.length
    && value.every((item) => options.includes(item));
}

export function parseProfile(text) {
  const profile = JSON.parse(text);
  if (!profile || profile.schema !== schema || !isUInt(profile.books, 1000000)
      || !isUInt(profile.completed, 100000) || !isUInt(profile.victories, profile.completed)
      || !validList(profile.unlocked, ["ready", ...paidTactics]) || !profile.unlocked.includes("ready")
      || profile.unlocked.some((id) => tactics[id].requires && !profile.unlocked.includes(tactics[id].requires))) {
    throw new Error("存档格式或版本不兼容。");
  }
  if (profile.run === null) return profile;
  const run = profile.run;
  const hero = run && heroes.find((entry) => entry.id === run.hero);
  if (!hero || !profile.unlocked.includes(run.initial) || !isUInt(run.seed, 4294967295)
      || !isUInt(run.chapter, chapters.length) || !isUInt(run.step, 3) || !isUInt(run.coins, 10000)
      || !isUInt(run.maxHp, hero.hp + 1) || run.maxHp < hero.hp
      || !isUInt(run.hp, run.maxHp) || run.hp < 1 || !isUInt(run.slots, 4) || run.slots < 2
      || !validList(run.skills, Object.keys(skills), run.slots)
      || !validList(run.tactics, Object.keys(tactics)) || !run.tactics.includes(run.initial)
      || !validList(run.kit, Object.keys(items)) || typeof run.ally !== "boolean"
      || !Array.isArray(run.route) || run.route.length !== run.chapter * 4 + run.step
      || run.route.some((id, index) => !chapters[Math.floor(index / 4)]?.columns[index % 4]?.some((node) => node.id === id))) {
    throw new Error("征程进度不完整。");
  }
  if (run.outcome !== null) {
    if (!run.outcome || run.pending !== null || typeof run.outcome.victory !== "boolean"
        || run.outcome.victory !== (run.chapter === chapters.length)
        || run.outcome.books !== (run.outcome.victory ? 10 : 2 * run.chapter)) {
      throw new Error("结算记录不完整。");
    }
    return profile;
  }
  if (run.chapter >= chapters.length) throw new Error("征程进度不完整。");
  if (run.pending === null) return profile;
  const pending = run.pending;
  const node = pending && currentNodes(run).find((entry) => entry.id === pending.id);
  const states = node?.enemies ? ["battle", "lost", ...(node.reward ? ["reward"] : [])] : [node?.kind];
  if (!node || !states.includes(pending.state) || !isUInt(pending.attempt, 99999)
      || !validList(pending.bought, node.stock ?? [])
      || !validList(pending.choices, node.reward ? Object.keys({ ...skills, ...tactics, ...items }) : [], 3)
      || (pending.state === "reward" && pending.choices.join("|") !== rewardOptions(run, node.reward).join("|"))) {
    throw new Error("当前关卡记录不完整。");
  }
  return profile;
}

export function itemDescription(category, id) {
  return (category === "gear" ? items : category === "skill" ? skills : tactics)[id];
}

export { ally };
