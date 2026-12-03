import { bossImage, bossesById, defaultTeam, difficulties, heroImage, heroes, minions, nations, nextMove, regions, rewards, roles, stages, version } from "./content.mjs";
import { drawHeroes, heroPool, heroTile, openRoster } from "../roster.mjs";
import {
  battleFor, confirmResult, finishTrial, newProfile, parseProfile, prepareBattle, profileKey, requestKey,
  retry, rewardIds, rewardOptions, stageOf, startTrial, takeReward, teamMax,
} from "./trial.mjs";

const pageRoot = document.querySelector("#main");
const saveDialog = document.querySelector("#save-dialog");
const saveFile = document.querySelector("#save-file");
const notice = document.querySelector("#notice");
const battleScreen = document.querySelector("#battle");
const battleBody = document.querySelector("#battle-body");
const forfeit = document.querySelector("#forfeit");
const battleName = document.querySelector("#battle-name");
const bossHp = document.querySelector("#boss-hp");
const nextLabel = document.querySelector("#next-label");
const nextMoveName = document.querySelector("#next-move");
const nextEffect = document.querySelector("#next-effect");
const lastMove = document.querySelector("#last-move");
const channel = "beast-trials:";
let profile = newProfile();
let loadProblem = "";
let page = "trial";
let chosenTeam = defaultTeam.slice();
let difficulty = "normal";
let shownBoss = 0;
let rewardSeat = 0;
let pile;
let active;
let timer;

document.querySelector("#version").textContent = "版本 " + version;

function fitTeam(pool) {
  const occupied = new Set(chosenTeam.filter((id) => pool.includes(id)));
  const remaining = pool.filter((id) => !occupied.has(id));
  chosenTeam = chosenTeam.map((id) => occupied.has(id) ? id : remaining.shift() ?? null);
}

fitTeam(heroPool());

function storedProfile() {
  const stored = localStorage.getItem(profileKey);
  return stored ? parseProfile(stored) : newProfile();
}

try {
  profile = storedProfile();
} catch {
  loadProblem = "未能读取上次的试炼存档。";
}

function message(text) {
  clearTimeout(timer);
  notice.textContent = text;
  notice.hidden = false;
  timer = setTimeout(() => { notice.hidden = true; }, 4500);
}

function write(change) {
  try {
    const current = loadProblem ? profile : storedProfile();
    if (!change(current)) {
      profile = current;
      render();
      message("当前进度已更新，请重新选择。");
      return false;
    }
    localStorage.setItem(profileKey, JSON.stringify(current));
    profile = current;
    loadProblem = "";
    render();
    return true;
  } catch (error) {
    message(error.message || "存档写入失败。");
    return false;
  }
}

function imageOfCard(id) {
  return "./image/card/" + id + ".png";
}

function ledger(run) {
  const route = run ? run.route.map((id) => bossesById[id]) : stages;
  return `<section aria-label="试炼关卡" class="section trials">
    <div class="heading-row"><h2>试炼关卡</h2>${run ? `<span class="subtle">已通过 ${run.stage + Number(run.phase === "reward")} / ${route.length}</span>` : ""}</div>
    ${regions.map((region, number) => {
      const regionStages = route.filter((stage) => stage.region === number);
      if (!regionStages.length) return "";
      return `<h3 class="region-heading">${region}</h3><div class="stage-list">${regionStages.map((stage) => {
        const index = route.indexOf(stage);
        const done = run && (index < run.stage || (index === run.stage && run.phase === "reward"));
        const current = run && index === run.stage && run.phase !== "reward";
        const state = done ? "已击败" : current ? "当前关卡" : "第 " + (index + 1) + " 关";
        return `<button class="stage-tile ${current ? "current" : ""}" data-action="boss" data-value="${stages.indexOf(stage)}" data-color="${stage.color}">
          <img src="${bossImage(stage)}" alt=""><span class="tile-wash"></span>
          <span class="stage-info"><small>${state}</small><strong>${stage.name}</strong><span>${stage.minions.length} 名随从</span></span>
        </button>`;
      }).join("")}</div>`;
    }).join("")}
  </section>`;
}

function selector() {
  return `<section class="section">
    <div class="heading-row">
      <h2>布置队伍</h2>
      <label class="select-label">难度
        <select id="difficulty">
          ${Object.entries(difficulties).map(([id, info]) => `<option value="${id}" ${id === difficulty ? "selected" : ""}>${info.name}</option>`).join("")}
        </select>
      </label>
    </div>
    <div class="roster-selection">${chosenTeam.map((id, seat) => `
      <div><label>${roles[seat]} · ${seat === 0 ? "你操控" : "电脑助战"}</label>
      <button class="roster-entry" data-action="pick-hero" data-value="${seat}" aria-label="更换${roles[seat]}">${id ? heroTile(id) : '<span class="roster-choice-placeholder">选择武将</span>'}</button></div>`).join("")}</div>
    <div class="roster-actions">
      <button class="quiet" data-action="pool">筛选将池 · ${heroPool().length}</button>
      <button class="quiet" data-action="random-team" ${heroPool().length < 3 ? "disabled" : ""}>随机编队</button>
      ${chosenTeam.some((id) => !id) ? '<span class="roster-note">请在将池中启用至少三名武将。</span>' : ""}
    </div>
  </section>`;
}

function banner(title, eyebrow, text, actions, outcome = false) {
  return `<section class="cover ${outcome ? "outcome" : ""}">
    <div class="cover-copy">
      <p class="eyebrow"><i aria-hidden="true"></i>${eyebrow}</p>
      <h1>${title}</h1>
      <p class="cover-detail">${text}</p>
      <div class="button-row">${actions}</div>
    </div>
  </section>`;
}

function home() {
  return banner("神兽试炼", "三武将组队", "率先锋、中坚和大将闯过三章十二关，带上战利品迎战除夕年兽。",
    `<button class="button primary" data-action="begin" ${chosenTeam.some((hero) => !hero) ? "disabled" : ""}>开始试炼 <span aria-hidden="true">›</span></button>
    <span class="selection">${difficulties[difficulty].name}</span>`)
    + selector() + ledger(null);
}

function rewardArt(reward) {
  return reward.card ? `<img class="reward-image" src="${imageOfCard(reward.card[2])}" alt="">`
    : `<span class="reward-glyph" aria-hidden="true">${reward.mark}</span>`;
}

function inventory(run) {
  return `<aside class="panel inventory">
    <h2>随行队伍</h2><p class="panel-detail">${difficulties[run.difficulty].name}难度</p>
    ${run.team.map((id, seat) => `<div class="inventory-list">
      <div class="inventory-hero"><img src="${heroImage(id)}" alt=""><div><h3>${heroes[id].name}</h3><span>${roles[seat]} · ${run.health[seat]}/${teamMax(run, seat)} 体力</span></div></div>
      ${rewardIds(run, seat).map((id) => `<details><summary>${rewards[id].name}</summary><p>${rewards[id].detail}</p></details>`).join("")}
    </div>`).join("")}
  </aside>`;
}

function offer(run) {
  const stage = stageOf(run);
  const old = rewardIds(run, rewardSeat);
  const rest = stage.region !== bossesById[run.route[run.stage + 1]].region;
  return `<section class="panel reward-panel">
    <p class="eyebrow">已击败${stage.name}</p>
    <h1>选择一项随行奖励</h1>
    <p class="panel-detail">${rest ? "进入下一章时全队会回满体力。" : "队员回复 " + difficulties[run.difficulty].recovery + " 点体力，倒下的队员以半血归队。"}奖励将随指定队员进入后续关卡。</p>
    <label class="select-label">领取队员 <select id="reward-seat">${run.team.map((id, seat) => `<option value="${seat}" ${seat === rewardSeat ? "selected" : ""}>${roles[seat]} · ${heroes[id].name}</option>`).join("")}</select></label>
    <div class="reward-list">${rewardOptions(run).map((id) => {
      const reward = rewards[id];
      const replaces = reward.slot && old.find((held) => rewards[held].slot === reward.slot);
      return `<article class="reward">
        <div class="reward-head">${rewardArt(reward)}<span><small>${reward.kind}</small><strong>${reward.name}</strong></span></div>
        <p>${reward.detail}</p>
        <button class="button secondary" data-action="reward" data-value="${id}" ${old.includes(id) ? "disabled" : ""}>${old.includes(id) ? "已携带" : replaces ? "更换" + rewards[replaces].name : "领取"}</button>
      </article>`;
    }).join("")}</div>
    <div class="button-row"><button class="quiet" data-action="reward" data-value="rest">${rest ? "跳过奖励" : "全队休整，回满体力"}</button></div>
  </section>`;
}

function camp(run) {
  const stage = stageOf(run);
  const lost = run.phase === "lost";
  const label = lost ? "败阵" : "第 " + (run.stage + 1) + " / " + run.route.length + " 关";
  const button = lost ? "重整再战" : run.phase === "battle" ? "从本关开局继续" : "迎战" + stage.name;
  const hp = stage.hp + difficulties[run.difficulty].extraHp;
  return `<section class="panel camp" data-color="${stage.color}">
    <div class="camp-copy">
      <p class="eyebrow">${label} · ${stage.place}</p>
      <h1>${stage.name}</h1>
      <div class="stats"><span>${hp} 体力</span>${stage.secondHp ? "<span>双形态</span>" : ""}<span>起手备有【${stage.supplyName}】</span></div>
      <p class="panel-detail">${stage.guide}</p>
      ${minionList(stage)}
      <div class="button-row">
        <button class="button primary" data-action="${lost ? "retry" : "enter"}">${button} <span aria-hidden="true">›</span></button>
        <button class="button secondary" data-action="boss" data-value="${stages.indexOf(stage)}">查看招式</button>
      </div>
      ${lost ? '<p class="muted retry-note">恢复到本关开战时的状态，重新洗牌。</p>' : ""}
    </div>
    <div class="camp-art"><img src="${bossImage(stage)}" alt=""></div>
  </section>`;
}

function trail(run) {
  if (run.phase === "won") {
    return banner("岁兽已退", difficulties[run.difficulty].name + "通关",
      run.team.map((id) => heroes[id].name).join("、") + "击败了 " + run.route.length + " 位首领。"
        + (run.retries ? "途中再战 " + run.retries + " 次。" : ""),
      '<button class="button primary" data-action="restart">开启新一轮</button>', true) + ledger(run);
  }
  return `<div class="run-layout">${run.phase === "reward" ? offer(run) : camp(run)}${inventory(run)}</div>
    ${ledger(run)}
    <button class="link-button abandon" data-action="abandon">结束本趟试炼</button>`;
}

function minionList(stage) {
  return `<div class="minion-list"><h3>随从</h3>${stage.minions.map((id) => {
    const minion = minions[id];
    return `<div><img src="${bossImage(minion)}" alt=""><span><strong>${minion.name}</strong><small>${minion.detail}</small></span></div>`;
  }).join("")}</div>`;
}

function moveList(boss, mode, phase) {
  const pattern = phase ? boss.secondMoves : boss.moves;
  return `<div class="move-list">${pattern.map((_, index) => {
    const move = nextMove(boss, index, phase, mode);
    return `<div><strong>${move.name}</strong><p>${move.effect}</p></div>`;
  }).join("")}</div>`;
}

function codex() {
  const stage = stages[shownBoss];
  const mode = profile.run?.difficulty ?? difficulty;
  const rules = difficulties[mode];
  return `<section class="section-heading"><h1>首领图鉴</h1><p>首领在准备阶段按顺序循环发动招式。牌桌上会提前显示下一招。</p></section>
    <div class="book-tabs" aria-label="选择首领">${stages.map((entry, index) => `
      <button class="quiet" data-action="boss" data-value="${index}" aria-pressed="${shownBoss === index}">${entry.name}</button>`).join("")}</div>
    <section class="codex panel" data-color="${stage.color}">
      <div class="portrait-panel"><img src="${bossImage(stage)}" alt=""></div>
      <div class="codex-copy"><p class="eyebrow">${stage.place} · ${rules.name}</p><h2>${stage.name}</h2><p class="panel-detail">${stage.guide}</p>
        <h3>${stage.secondMoves ? "第一形态" : "招式循环"} · ${stage.hp + rules.extraHp} 体力</h3>
        ${moveList(stage, mode, 0)}
        ${stage.secondMoves ? `<h3>${stage.secondName} · ${stage.secondHp + Number(rules.stronger)} 体力</h3>${moveList(stage, mode, 1)}` : ""}
        ${minionList(stage)}
      </div>
    </section>`;
}

function showPile() {
  const entries = pile?.cards;
  return `<section class="section-heading"><h1>试炼牌库</h1><p>使用标准、军争和六种国战牌。</p></section>
    ${pile ? `<div class="pile-count"><span><b>${pile.standard + pile.war}</b> 标准与军争</span><span><b>${pile.national}</b> 国战加入</span><span><b>${pile.standard + pile.war + pile.national}</b> 普通摸牌堆</span></div>` : ""}
    <div class="pile-layout">
      <section class="panel"><h2>国战牌</h2><div class="card-list">
        ${Object.entries(nations).map(([id, name]) => `<div><img src="${imageOfCard(id)}" alt=""><strong>${name}</strong><small>${entries?.[id] ?? ""} 张</small></div>`).join("")}
      </div></section>
      <section class="panel"><h2>特殊装备</h2><p class="panel-detail">在闯关奖励中取得，装备随行。</p>
      ${["talisman", "chart"].map((id) => `<div class="special-card">${rewardArt(rewards[id])}<div><strong>${rewards[id].name}</strong><p>${rewards[id].detail}</p></div></div>`).join("")}
      </section>
    </div>`;
}

function render() {
  document.querySelectorAll("nav button").forEach((button) => {
    if (button.dataset.page === page) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (page === "codex") pageRoot.innerHTML = codex();
  else if (page === "pile") pageRoot.innerHTML = showPile();
  else pageRoot.innerHTML = profile.run ? trail(profile.run) : home();
}

function switchPage(value) {
  page = value;
  render();
  window.scrollTo(0, 0);
}

function openBattle() {
  if (active) return;
  const run = battleFor(profile.run);
  if (!run) return;
  const stage = stageOf(run);
  try {
    sessionStorage.setItem(requestKey, JSON.stringify(run));
  } catch {
    message("浏览器无法保存本场状态。");
    return;
  }
  battleName.textContent = stage.name;
  bossHp.textContent = "";
  nextLabel.textContent = "";
  nextMoveName.textContent = "正在布置牌局…";
  nextEffect.textContent = "";
  lastMove.textContent = "";
  forfeit.disabled = true;
  const frame = document.createElement("iframe");
  frame.title = "无名杀神兽牌局";
  frame.src = "./shenshou-battle.html";
  const timeout = setTimeout(() => { nextMoveName.textContent = "载入较慢，可返回后重进"; }, 20000);
  active = { frame, token: run.token, timeout };
  document.body.classList.add("in-battle");
  battleScreen.hidden = false;
  battleBody.replaceChildren(frame);
}

function closeBattle() {
  clearTimeout(active?.timeout);
  active = null;
  battleBody.replaceChildren();
  battleScreen.hidden = true;
  document.body.classList.remove("in-battle");
  sessionStorage.removeItem(requestKey);
}

function receiveResult(data) {
  closeBattle();
  page = "trial";
  write((current) => confirmResult(current, data));
  window.scrollTo(0, 0);
}

window.addEventListener("message", (event) => {
  if (!active || event.origin !== location.origin || event.source !== active.frame.contentWindow) return;
  const data = event.data;
  if (!data || typeof data.type !== "string") return;
  if (data.type === channel + "error") {
    clearTimeout(active.timeout);
    nextMoveName.textContent = data.message;
  }
  if (data.token !== active.token) return;
  if (data.type === channel + "ready") {
    clearTimeout(active.timeout);
    forfeit.disabled = false;
  }
  if (data.type === channel + "intent") {
    battleName.textContent = data.form;
    bossHp.textContent = data.hp + "/" + data.maxHp;
    nextLabel.textContent = "下一招";
    nextMoveName.textContent = data.move.name;
    nextEffect.textContent = data.move.effect;
    lastMove.textContent = data.last;
  }
  if (data.type === channel + "result") receiveResult(data);
});

function exportSave() {
  const link = document.createElement("a");
  link.download = "神兽试炼-存档.json";
  link.href = URL.createObjectURL(new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  message("存档已导出。");
}

saveFile.addEventListener("change", async () => {
  const file = saveFile.files[0];
  saveFile.value = "";
  if (!file) return;
  try {
    if (file.size > 262144) throw new Error("这份文件不像神兽试炼存档。");
    const imported = parseProfile(await file.text());
    if ((profile.run || profile.wins.normal || profile.wins.hard) && !confirm("导入会替换本设备的存档，继续吗？")) return;
    localStorage.setItem(profileKey, JSON.stringify(imported));
    loadProblem = "";
    profile = imported;
    saveDialog.close();
    switchPage("trial");
    message("已恢复试炼存档。");
  } catch (error) {
    message(error instanceof SyntaxError ? "无法读取这份 JSON 存档。" : error.message);
  }
});

window.addEventListener("storage", (event) => {
  if (event.key !== profileKey) return;
  try {
    profile = storedProfile();
    render();
  } catch {
    message("无法读取另一页更新的试炼存档。");
  }
});

pageRoot.addEventListener("change", (event) => {
  if (event.target.id === "reward-seat") {
    rewardSeat = Number(event.target.value);
    render();
    document.querySelector("#reward-seat")?.focus();
    return;
  }
  if (event.target.id !== "difficulty" || !Object.hasOwn(difficulties, event.target.value)) return;
  difficulty = event.target.value;
  render();
  document.querySelector("#difficulty")?.focus();
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  const { action, value, page: requestedPage } = button.dataset;
  if (requestedPage) {
    switchPage(requestedPage);
    return;
  }
  switch (action) {
    case "pick-hero": {
      const seat = Number(value);
      openRoster({ title: "选择" + roles[seat], exclude: chosenTeam.filter((id, index) => seat !== index), onPick(id) {
        chosenTeam[seat] = id;
        render();
      } });
      break;
    }
    case "pool":
      openRoster({ title: "筛选将池", onSave(pool) { fitTeam(pool); render(); } });
      break;
    case "random-team":
      chosenTeam = drawHeroes(3);
      render();
      break;
    case "boss":
      shownBoss = Number(value);
      switchPage("codex");
      break;
    case "begin":
      if (write((current) => startTrial(current, chosenTeam, difficulty))) window.scrollTo(0, 0);
      break;
    case "enter":
      if (write((current) => prepareBattle(current.run))) openBattle();
      break;
    case "retry":
      if (write((current) => retry(current.run))) openBattle();
      break;
    case "reward":
      if (write((current) => takeReward(current.run, value, rewardSeat))) window.scrollTo(0, 0);
      break;
    case "return": closeBattle(); break;
    case "forfeit":
      if (active && confirm("结束这场牌局并判负？")) receiveResult({ token: active.token, won: false });
      break;
    case "restart": write(finishTrial); break;
    case "abandon":
      if (confirm("结束本趟试炼？")) write(finishTrial);
      break;
    case "saves": saveDialog.showModal(); break;
    case "close-saves": saveDialog.close(); break;
    case "export": exportSave(); break;
    case "import": saveFile.click(); break;
  }
});

render();
if (loadProblem) message(loadProblem);
fetch("./trial/pile.json").then((response) => response.ok ? response.json() : null).then((data) => {
  pile = data;
  if (page === "pile") render();
}).catch(() => {});
