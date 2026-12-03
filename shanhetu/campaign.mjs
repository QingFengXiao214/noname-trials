import { ally, chapters, encounters, enemies, events, heroes, items, legacyChapters, skills, tactics } from "./content.mjs";
import { difficultyNames, difficultyOf } from "./expedition.mjs";

export const storageKey = "noname-shanhetu.profile";
export const battleKey = "noname-shanhetu.battle";
const schema = 2;
const paidTactics = Object.keys(tactics).filter((id) => tactics[id].cost);
const starterSkills = Object.keys(skills).filter((id) => !["bazhen", "huoji", "kanpo", "qiangxi", "luanji", "zhaxiang", "gongxin", "jieming"].includes(id));
const specialGear = ["tianjitu", "taigongyinfu"];
const has = (object, key) => typeof key === "string" && Object.hasOwn(object, key);
const uint = (value, max) => Number.isSafeInteger(value) && value >= 0 && value <= max;
const list = (values, valid, max = 100) => Array.isArray(values) && values.length <= max
  && new Set(values).size === values.length && values.every(valid);

export function createProfile() {
  return { schema, books: 0, unlocked: ["ready"], clears: [], completed: 0, victories: 0, run: null };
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

export function openingSlots(profile) {
  return Math.min(6, 1 + profile.clears.length);
}

export function availableTiers(profile) {
  return Math.min(difficultyNames.length, 2 + Math.max(-1, ...profile.clears.map((rank) => Math.floor(rank / 5))));
}

export function chapterList(run) {
  return run?.legacy ? legacyChapters : chapters;
}

export function currentNodes(run) {
  return chapterList(run)[run.chapter]?.columns[run.step] ?? [];
}

export function companion(run) {
  return run.hero === ally.id ? { id: "re_guojia", name: "界郭嘉" } : ally;
}

function buildSkillPool(profile) {
  return [
    ...starterSkills,
    ...(profile.unlocked.includes("inheritance") ? ["kanpo", "bazhen", "jieming"] : []),
    ...(profile.unlocked.includes("strike") ? ["luanji", "huoji", "qiangxi", "gongxin"] : []),
    ...(profile.unlocked.includes("rage") ? ["zhaxiang"] : []),
  ];
}

export function beginRun(profile, hero, selected, rank = 0, seed = randomSeed()) {
  if (profile.run || !has(heroes, hero) || !uint(rank, availableTiers(profile) * 5 - 1)
      || !list(selected, (id) => profile.unlocked.includes(id), openingSlots(profile)) || !selected.length) return false;
  const hp = heroes[hero].health;
  const run = {
    seed, hero, opening: selected.slice(), rank, chapter: 0, step: 0, coins: 0, hp, maxHp: hp,
    slots: 2, skills: [], learned: [], tactics: [], kit: [], owned: [], ally: false,
    repertoire: buildSkillPool(profile), availableTactics: profile.unlocked.slice(),
    route: [], pending: null, outcome: null,
  };
  for (const id of selected) addTactic(run, id);
  if (selected.includes("inheritance")) {
    const inherited = shuffle(freeSkills(run), seededRandom(seed))[0];
    if (inherited) learn(run, inherited);
  }
  profile.run = run;
  return true;
}

export function unlockTactic(profile, id) {
  const tactic = has(tactics, id) && tactics[id];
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
  run.pending = { id, state: node.enemies ? "battle" : node.kind, attempt: 0, bought: [], choices: [], refresh: 0 };
  if (node.kind === "shop") run.pending.stock = rollShop(run);
  return true;
}

function battleToken(run) {
  return [run.seed, run.pending.id, run.pending.attempt].join("-");
}

export function makeBattle(run) {
  if (run?.pending?.state !== "battle") return null;
  return {
    token: battleToken(run), seed: run.seed, attempt: run.pending.attempt, turn: run.route.length,
    hero: run.hero, node: run.pending.id, hp: run.hp, maxHp: run.maxHp, slots: run.slots, rank: run.rank,
    skills: run.skills.slice(), tactics: run.tactics.slice(), kit: run.kit.slice(), ally: run.ally,
    chapter: run.chapter, coins: run.coins,
  };
}

export function readBattle(raw) {
  const battle = JSON.parse(raw ?? "null");
  const node = battle && has(encounters, battle.node) && encounters[battle.node];
  if (!node?.enemies || !has(heroes, battle.hero) || !uint(battle.seed, 4294967295) ||
      !uint(battle.attempt, 99999) || !uint(battle.turn, 27) || !uint(battle.chapter, 2) ||
      !uint(battle.rank ?? 0, 24) || !uint(battle.hp, 60) || !battle.hp || !uint(battle.maxHp, 60) || battle.maxHp < battle.hp ||
      !uint(battle.slots, 4) || battle.slots < 2 || !list(battle.skills, (id) => has(skills, id), battle.slots) ||
      !list(battle.tactics, (id) => has(tactics, id)) || !list(battle.kit, (id) => has(items, id), 9) ||
      typeof battle.ally !== "boolean" || battle.token !== [battle.seed, battle.node, battle.attempt].join("-")) return null;
  return { ...battle, rank: battle.rank ?? 0, coins: battle.coins ?? 0,
    kind: node.kind, enemies: node.enemies.map((id) => ({ id, ...enemies[id] })) };
}

function nextNode(run) {
  const route = chapterList(run);
  run.route.push(run.pending.id);
  run.pending = null;
  run.step++;
  if (run.step < route[run.chapter].columns.length) return;
  run.chapter++;
  run.step = 0;
  if (run.chapter < route.length) run.hp = Math.min(run.maxHp, run.hp + 2);
}

function finishRun(profile, victory) {
  const run = profile.run;
  if (!run || run.outcome) return false;
  const books = run.legacy ? (victory ? 10 : 2 * run.chapter)
    : victory ? 14 + run.rank * 2 : run.chapter * 3 + Math.floor(run.step / 3);
  run.outcome = { victory, books };
  run.pending = null;
  profile.books += books;
  profile.completed++;
  if (victory) {
    profile.victories++;
    if (!profile.clears.includes(run.rank)) profile.clears.push(run.rank);
  }
  return true;
}

export function settleBattle(profile, result) {
  const run = profile.run;
  if (run?.pending?.state !== "battle" || result.token !== battleToken(run) || typeof result.won !== "boolean") return false;
  if (!result.won) {
    run.pending.state = "lost";
    return true;
  }
  if (!uint(result.hp, run.maxHp) || !result.hp) return false;
  const node = encounters[run.pending.id];
  const recovery = run.legacy ? 0 : node.kind === "boss" && run.tactics.includes("hearty") ? 2 : 1;
  run.hp = Math.min(run.maxHp, result.hp + recovery);
  run.coins += node.coins;
  if (node.reward) {
    run.pending.state = "reward";
    run.pending.choices = rewardOptions(run, node.reward);
  } else {
    nextNode(run);
    if (run.chapter === chapterList(run).length) finishRun(profile, true);
  }
  return true;
}

function freeSkills(run) {
  const hostSkills = heroes[run.hero].skillIds;
  return run.repertoire.filter((id) => !run.learned.includes(id) && !hostSkills.includes(id));
}

function freeTactics(run) {
  const available = ["endure", "hidden", "rage", "strike", "supply", "vitality", "double", "opening", "seal", "market", "ghost", "plenty"];
  return [...new Set([...available, ...run.availableTactics])].filter((id) => !run.tactics.includes(id));
}

function gearPool(run) {
  return Object.keys(items).filter((id) => !run.owned.includes(id) && (run.chapter >= 1 || !specialGear.includes(id)));
}

function rewardOptions(run, type) {
  const random = seededRandom(run.seed ^ Math.imul(run.route.length + 7, 123457));
  const offers = { skill: freeSkills(run), tactic: freeTactics(run), gear: gearPool(run) };
  if (type === "mixed") return Object.values(offers).flatMap((kind) => shuffle(kind, random).slice(0, 1));
  return shuffle(offers[type], random).slice(0, 3);
}

export function offerKind(id) {
  if (has(skills, id)) return "skill";
  if (has(tactics, id)) return "tactic";
  if (has(items, id)) return "gear";
  return null;
}

function learn(run, id, replaced) {
  if (run.learned.includes(id) || heroes[run.hero].skillIds.includes(id)) return false;
  run.learned.push(id);
  if (run.skills.length < run.slots) run.skills.push(id);
  else if (run.skills.includes(replaced)) run.skills[run.skills.indexOf(replaced)] = id;
  return true;
}

function addTactic(run, id) {
  if (run.tactics.includes(id)) return false;
  run.tactics.push(id);
  if (id === "vitality" || id === "hearty") {
    run.maxHp++;
    run.hp++;
  }
  if (id === "atelier") run.slots = Math.min(4, run.slots + 1);
  if (id === "recruit") run.ally = true;
  if (id === "dowry") {
    run.coins += 180;
    acquire(run, "tao");
  }
  return true;
}

function canEdit(run) {
  return run && !run.outcome && !["battle", "lost"].includes(run.pending?.state);
}

export function toggleLearned(run, id) {
  if (!canEdit(run) || !run.learned.includes(id)) return false;
  if (run.skills.includes(id)) run.skills.splice(run.skills.indexOf(id), 1);
  else if (run.skills.length < run.slots) run.skills.push(id);
  else return false;
  return true;
}

function fitKit(run, id) {
  const item = items[id];
  if (item.slot) run.kit = run.kit.filter((owned) => items[owned].slot !== item.slot);
  else if (run.kit.filter((owned) => !items[owned].slot).length >= 4) return false;
  run.kit.push(id);
  return true;
}

function acquire(run, id) {
  if (run.owned.includes(id)) return false;
  run.owned.push(id);
  fitKit(run, id);
  return true;
}

export function toggleKit(run, id) {
  if (!canEdit(run) || !run.owned.includes(id)) return false;
  if (run.kit.includes(id)) run.kit.splice(run.kit.indexOf(id), 1);
  else return fitKit(run, id);
  return true;
}

function gainOffer(run, id, replaced) {
  const type = offerKind(id);
  if (type === "skill") return learn(run, id, replaced);
  if (type === "tactic") return addTactic(run, id);
  return type === "gear" && acquire(run, id);
}

export function takeReward(run, id, replaced) {
  if (run?.pending?.state !== "reward") return false;
  if (id === "coins") run.coins += 90;
  else if (!run.pending.choices.includes(id) || !gainOffer(run, id, replaced)) return false;
  nextNode(run);
  return true;
}

export function takeEventChoice(run, index, replaced) {
  if (run?.pending?.state !== "event") return false;
  const node = encounters[run.pending.id];
  const grant = events[node.event].choices[index]?.grant;
  if (!grant) return false;
  if (grant.skill) learn(run, grant.skill, replaced);
  if (grant.tactic) addTactic(run, grant.tactic);
  if (grant.item) acquire(run, grant.item);
  if (grant.ally) run.ally = true;
  if (grant.slot) {
    if (run.slots < 4) run.slots++;
    else {
      run.coins += grant.excess ?? 0;
      if (grant.excessSkill) learn(run, grant.excessSkill, replaced);
    }
  }
  run.coins += grant.coins ?? 0;
  run.hp = Math.min(run.maxHp, run.hp + (grant.hp ?? 0));
  nextNode(run);
  return true;
}

export function shopStock(run) {
  return run.pending.stock ?? rollShop(run);
}

function rollShop(run) {
  const node = encounters[run.pending.id];
  if (run.legacy) return node.stock;
  const random = seededRandom(run.seed ^ Math.imul(run.route.length + 3, 137) ^ Math.imul(run.pending.refresh, 10513));
  const fixed = run.pending.refresh ? [] : node.stock;
  return [...new Set([
    ...fixed, ...shuffle(gearPool(run), random).slice(0, 4),
    ...shuffle(freeSkills(run), random).slice(0, 2), ...shuffle(freeTactics(run), random).slice(0, 1),
  ])];
}

export function priceOf(run, id) {
  const category = offerKind(id);
  const base = category === "gear" ? items[id].price : category === "tactic" ? 220 : 150;
  return run.tactics.includes("market") ? Math.floor(base * 0.8) : base;
}

export function purchase(run, id, replaced) {
  if (run?.pending?.state !== "shop" || !shopStock(run).includes(id)
      || run.pending.bought.includes(id) || run.coins < priceOf(run, id)) return false;
  const price = priceOf(run, id);
  if (!gainOffer(run, id, replaced)) return false;
  run.coins -= price;
  run.pending.bought.push(id);
  return true;
}

export function refreshShop(run) {
  if (run?.pending?.state !== "shop" || run.legacy || run.coins < 55) return false;
  run.coins -= 55;
  run.pending.refresh++;
  run.pending.bought = [];
  run.pending.stock = rollShop(run);
  return true;
}

export function leaveShop(run) {
  if (run?.pending?.state !== "shop") return false;
  nextNode(run);
  return true;
}

export function useCamp(run, action) {
  if (run?.pending?.state !== "camp") return false;
  if (action === "heal") run.hp = Math.min(run.maxHp, run.hp + 3);
  else if (action === "slot" && run.slots < 4) run.slots++;
  else if (action === "supplies") run.coins += 125;
  else return false;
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

function migrate(profile) {
  if (profile.schema !== 1) return;
  profile.schema = schema;
  profile.clears = profile.victories ? [0] : [];
  if (!profile.run) return;
  const run = profile.run;
  run.legacy = true;
  run.opening = [run.initial];
  run.rank = 0;
  run.learned = run.skills;
  run.skills = run.skills?.slice();
  run.owned = run.kit;
  run.kit = run.kit?.slice();
  run.repertoire = buildSkillPool(profile);
  run.availableTactics = profile.unlocked;
  if (run.pending) run.pending.refresh = 0;
}

export function parseProfile(text) {
  const profile = JSON.parse(text);
  if (profile) migrate(profile);
  if (!profile || profile.schema !== schema || !uint(profile.books, 1000000) || !uint(profile.completed, 100000)
      || !uint(profile.victories, profile.completed) || !list(profile.clears, (rank) => uint(rank, 24), 25)
      || !list(profile.unlocked, (id) => id === "ready" || paidTactics.includes(id)) || !profile.unlocked.includes("ready")
      || profile.unlocked.some((id) => tactics[id].requires && !profile.unlocked.includes(tactics[id].requires))) {
    throw new Error("存档格式或版本不兼容。");
  }
  if (profile.run === null) return profile;
  const run = profile.run;
  const map = chapterList(run);
  if (!run || !has(heroes, run.hero) || !uint(run.seed, 4294967295) || !uint(run.rank, 24)
      || !uint(run.chapter, map.length) || !uint(run.step, (map[run.chapter]?.columns.length ?? 1) - 1)
      || !uint(run.coins, 1000000) || !uint(run.hp, 60) || !run.hp || !uint(run.maxHp, 60) || run.maxHp < run.hp
      || !uint(run.slots, 4) || run.slots < 2 || !list(run.learned, (id) => has(skills, id))
      || !list(run.skills, (id) => run.learned.includes(id), run.slots)
      || !list(run.repertoire, (id) => has(skills, id)) || !list(run.availableTactics, (id) => has(tactics, id))
      || !list(run.tactics, (id) => has(tactics, id)) || !list(run.opening, (id) => run.tactics.includes(id), 6)
      || !run.opening.length || !list(run.owned, (id) => has(items, id))
      || !list(run.kit, (id) => run.owned.includes(id), 9) || typeof run.ally !== "boolean" || !Array.isArray(run.route)) {
    throw new Error("征程进度不完整。");
  }
  const visited = map.slice(0, run.chapter).flatMap(({ columns }) => columns).concat(map[run.chapter]?.columns.slice(0, run.step) ?? []);
  if (visited.length !== run.route.length || visited.some((nodes, index) => !nodes.some(({ id }) => id === run.route[index]))) {
    throw new Error("征程路线不完整。");
  }
  if (run.outcome !== null) {
    if (!run.outcome || run.pending !== null || typeof run.outcome.victory !== "boolean"
        || run.outcome.victory !== (run.chapter === map.length) || !uint(run.outcome.books, 1000)) {
      throw new Error("结算记录不完整。");
    }
    return profile;
  }
  if (run.chapter >= map.length) throw new Error("征程进度不完整。");
  if (run.pending === null) return profile;
  const pending = run.pending;
  const node = pending && currentNodes(run).find((entry) => entry.id === pending.id);
  const states = node?.enemies ? ["battle", "lost", ...(node.reward ? ["reward"] : [])] : [node?.kind];
  if (!node || !states.includes(pending.state) || !uint(pending.attempt, 99999) || !uint(pending.refresh, 99999)
      || !list(pending.bought, (id) => Boolean(offerKind(id)), 12)
      || (pending.stock !== undefined && !list(pending.stock, (id) => Boolean(offerKind(id)), 12))
      || !list(pending.choices, (id) => Boolean(offerKind(id)), 3)) {
    throw new Error("当前关卡记录不完整。");
  }
  return profile;
}

export { difficultyNames, difficultyOf };
