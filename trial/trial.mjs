import { difficulties, heroes, rewards, stages } from "./content.mjs";

export const profileKey = "noname-beast-trials.profile";
export const requestKey = "noname-beast-trials.battle";
const phases = ["ready", "battle", "lost", "reward", "won"];
const schema = 1;
const has = (object, key) => typeof key === "string" && Object.hasOwn(object, key);
const integer = (value, limit) => Number.isSafeInteger(value) && value >= 0 && value <= limit;

export function newProfile() {
  return { schema, wins: { normal: 0, hard: 0 }, run: null };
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

export function startTrial(profile, hero, difficulty, seedValue = seed()) {
  if (profile.run || !has(heroes, hero) || !has(difficulties, difficulty)) return false;
  profile.run = { hero, difficulty, seed: seedValue, stage: 0, phase: "ready", attempt: 0, carried: [], retries: 0 };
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
  } else if (run.stage === stages.length - 1) {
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
  const available = stages[run.stage].offers.filter((id) => !run.carried.includes(id));
  const order = shuffled(available, run.seed ^ Math.imul(run.stage + 17, 87211));
  return order.slice(0, 3);
}

export function takeReward(run, id) {
  if (!rewardOptions(run).includes(id)) return false;
  const choice = rewards[id];
  if (choice.slot) run.carried = run.carried.filter((held) => rewards[held].slot !== choice.slot);
  run.carried.push(id);
  run.stage++;
  run.attempt = 0;
  run.phase = "ready";
  return true;
}

export function finishTrial(profile) {
  if (!profile.run) return false;
  profile.run = null;
  return true;
}

function validRun(run) {
  if (!run || !has(heroes, run.hero) || !has(difficulties, run.difficulty) || !integer(run.seed, 4294967295)
      || !integer(run.stage, stages.length) || !phases.includes(run.phase) || !integer(run.retries, 100000)
      || !integer(run.attempt, run.retries) || !Array.isArray(run.carried)
      || run.carried.length > Math.min(run.stage, stages.length - 1)
      || new Set(run.carried).size !== run.carried.length || run.carried.some((id) => !has(rewards, id))) {
    return false;
  }
  const slots = run.carried.map((id) => rewards[id].slot).filter(Boolean);
  return slots.length === new Set(slots).size
    && (run.phase === "won") === (run.stage === stages.length)
    && (run.phase !== "reward" || run.stage < stages.length - 1);
}

export function parseProfile(text) {
  const value = JSON.parse(text);
  if (!value || value.schema !== schema || !integer(value.wins?.normal, 100000) || !integer(value.wins?.hard, 100000)
      || (value.run !== null && !validRun(value.run))) {
    throw new Error("这份文件与神兽试炼的存档格式不匹配。");
  }
  return value;
}

export function readBattle(text) {
  const run = JSON.parse(text ?? "null");
  return validRun(run) && run.phase === "battle" && run.token === tokenFor(run) ? run : null;
}

export function createPile(standard, extra, guozhan, run, nations) {
  const brought = guozhan.filter((entry) => has(nations, entry[2]));
  const order = run.seed ^ Math.imul(run.stage + 13, 31337) ^ Math.imul(run.attempt, 172689);
  return shuffled([...standard, ...extra, ...brought], order).map((entry) => entry.slice());
}
