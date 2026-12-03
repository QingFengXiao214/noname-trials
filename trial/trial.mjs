import { bossesById, defaultRoute, defaultTeam, difficulties, heroes, legacyRoute, rewards } from "./content.mjs";

export const profileKey = "noname-beast-trials.profile";
export const requestKey = "noname-beast-trials.battle";
const phases = ["ready", "battle", "lost", "reward", "won"];
const schema = 2;
const has = (object, key) => typeof key === "string" && Object.hasOwn(object, key);
const integer = (value, limit) => Number.isSafeInteger(value) && value >= 0 && value <= limit;

export function newProfile() {
  return { schema, wins: { normal: 0, hard: 0, nightmare: 0 }, run: null };
}

export function seed() {
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
}

export function shuffled(values, seedValue) {
  const result = values.slice();
  let state = seedValue >>> 0;
  for (let index = result.length - 1; index > 0; index--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const swap = Math.floor(state / 4294967296 * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function validTeam(team) {
  return Array.isArray(team) && team.length === 3 && new Set(team).size === 3 && team.every((id) => has(heroes, id));
}

export function stageOf(run) {
  return bossesById[run.route[run.stage]];
}

export function rewardIds(run, seat) {
  return run.carried.filter((reward) => reward.seat === seat).map((reward) => reward.id);
}

export function teamMax(run, seat) {
  return heroes[run.team[seat]].health + Number(rewardIds(run, seat).includes("tonic"));
}

export function startTrial(profile, team, difficulty, seedValue = seed()) {
  if (profile.run || !validTeam(team) || !has(difficulties, difficulty)) return false;
  profile.run = {
    team: team.slice(), difficulty, seed: seedValue, route: defaultRoute.slice(), stage: 0, phase: "ready",
    attempt: 0, carried: [], health: team.map((id) => heroes[id].health), retries: 0,
  };
  return true;
}

export function prepareBattle(run) {
  if (run?.phase === "battle") return true;
  if (run?.phase !== "ready") return false;
  run.phase = "battle";
  return true;
}

function tokenFor({ seed: seedValue, stage, attempt }) {
  return [seedValue, stage, attempt].join("-");
}

export function battleFor(run) {
  if (run?.phase !== "battle") return null;
  return { ...run, token: tokenFor(run) };
}

export function confirmResult(profile, data) {
  const run = profile.run;
  if (run?.phase !== "battle" || data?.token !== tokenFor(run) || typeof data.won !== "boolean") return false;
  if (!data.won) {
    run.phase = "lost";
    return true;
  }
  if (!validHealth(run, data.health, true)) return false;
  run.health = data.health.slice();
  if (run.stage === run.route.length - 1) {
    run.stage++;
    run.phase = "won";
    profile.wins[run.difficulty]++;
  } else {
    run.phase = "reward";
  }
  return true;
}

export function retry(run) {
  if (run?.phase !== "lost" || run.retries === 100000) return false;
  run.attempt++;
  run.retries++;
  run.phase = "battle";
  return true;
}

export function rewardOptions(run) {
  if (run?.phase !== "reward") return [];
  const available = stageOf(run).offers.filter((id) => run.team.some((_, seat) => !rewardIds(run, seat).includes(id)));
  return shuffled(available, run.seed ^ Math.imul(run.stage + 17, 87211)).slice(0, 3);
}

export function takeReward(run, id, seat) {
  if (run?.phase !== "reward") return false;
  if (id !== "rest") {
    if (!integer(seat, 2) || !rewardOptions(run).includes(id) || rewardIds(run, seat).includes(id)) return false;
    const { slot } = rewards[id];
    if (slot) run.carried = run.carried.filter((reward) => reward.seat !== seat || rewards[reward.id].slot !== slot);
    run.carried.push({ id, seat });
    if (id === "tonic" && run.health[seat] > 0) run.health[seat]++;
  }
  const previous = stageOf(run);
  run.stage++;
  const rest = id === "rest" || previous.region !== stageOf(run).region;
  const recovery = difficulties[run.difficulty].recovery;
  run.health = run.health.map((hp, index) => {
    const maximum = teamMax(run, index);
    if (rest) return maximum;
    return hp ? Math.min(maximum, hp + recovery) : Math.ceil(maximum / 2);
  });
  run.attempt = 0;
  run.phase = "ready";
  return true;
}

export function finishTrial(profile) {
  if (!profile.run) return false;
  profile.run = null;
  return true;
}

function migrateRun(run) {
  if (!run || run.team) return run;
  const team = [run.hero, ...defaultTeam.filter((id) => id !== run.hero)].slice(0, 3);
  const carried = Array.isArray(run.carried) ? run.carried.map((id) => ({ id, seat: 0 })) : run.carried;
  const migrated = { ...run, route: legacyRoute.slice(), team, carried };
  if (validTeam(team) && Array.isArray(carried) && carried.every(({ id }) => has(rewards, id))) {
    migrated.health = team.map((_, seat) => teamMax(migrated, seat));
  }
  return migrated;
}

function validHealth(run, health, allowDowned) {
  return Array.isArray(health) && health.length === 3 && health.some((hp) => hp > 0) &&
    health.every((hp, seat) => integer(hp, teamMax(run, seat)) && (allowDowned || hp > 0));
}

function validRun(run) {
  if (!run || !validTeam(run.team) || !has(difficulties, run.difficulty) || !integer(run.seed, 4294967295)
      || !Array.isArray(run.route) || ![defaultRoute.join("|"), legacyRoute.join("|")].includes(run.route.join("|"))
      || !integer(run.stage, run.route.length) || !phases.includes(run.phase) || !integer(run.retries, 100000)
      || !integer(run.attempt, run.retries) || !Array.isArray(run.carried)
      || run.carried.length > Math.min(run.stage, run.route.length - 1)
      || run.carried.some((reward) => !reward || !has(rewards, reward.id) || !integer(reward.seat, 2))) {
    return false;
  }
  const slots = run.carried.map(({ id, seat }) => seat + "-" + (rewards[id].slot ?? id));
  return new Set(slots).size === slots.length
    && (run.phase === "won") === (run.stage === run.route.length)
    && (run.phase !== "reward" || run.stage < run.route.length - 1)
    && validHealth(run, run.health, ["won", "reward"].includes(run.phase));
}

export function parseProfile(text) {
  const value = JSON.parse(text);
  if (value?.schema === 1) {
    value.schema = schema;
    if (value.wins) value.wins.nightmare = 0;
    value.run = migrateRun(value.run);
  }
  if (!value || value.schema !== schema || Object.keys(difficulties).some((id) => !integer(value.wins?.[id], 100000))
      || (value.run !== null && !validRun(value.run))) {
    throw new Error("这份文件与神兽试炼的存档格式不匹配。");
  }
  return value;
}

export function readBattle(text) {
  const run = migrateRun(JSON.parse(text ?? "null"));
  return validRun(run) && run.phase === "battle" && run.token === tokenFor(run) ? run : null;
}

export function createPile(standard, extra, guozhan, run, nations) {
  const brought = guozhan.filter((entry) => has(nations, entry[2]));
  const order = run.seed ^ Math.imul(run.stage + 13, 31337) ^ Math.imul(run.attempt, 172689);
  return shuffled([...standard, ...extra, ...brought], order).map((entry) => entry.slice());
}
