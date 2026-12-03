import { ally, chapters, encounters, enemies, events, heroes, items, kindInfo, nationalCards, portraitPath, skills, tactics, version } from "./content.mjs";
import {
  battleKey, beginRun, chooseNode, createProfile, endRun, itemDescription, leaveShop, makeBattle, parseProfile,
  purchase, retireRun, retryBattle, settleBattle, storageKey, takeEventChoice, takeReward, unlockTactic, useCamp,
} from "./campaign.mjs";

const app = document.querySelector("#app");
const battleScreen = document.querySelector("#battle");
const battleContent = document.querySelector("#battle-content");
const battleStatus = document.querySelector("#battle-status");
const saves = document.querySelector("#save-dialog");
const saveFile = document.querySelector("#save-file");
const notice = document.querySelector("#notice");
let profile;
try {
  const stored = localStorage.getItem(storageKey);
  profile = stored ? parseProfile(stored) : createProfile();
} catch {
  profile = createProfile();
  queueMicrotask(() => showNotice("浏览器无法读取上次的存档。"));
}
let page = "campaign";
let selection = heroes[0].id;
let initial = "ready";
let activeBattle;
let messageTimer;
let pile;
document.querySelector("#edition").textContent = "私人试玩版 " + version;

function showNotice(message) {
  clearTimeout(messageTimer);
  notice.textContent = message;
  notice.hidden = false;
  messageTimer = setTimeout(() => { notice.hidden = true; }, 3600);
}

function readProfile() {
  const stored = localStorage.getItem(storageKey);
  return stored ? parseProfile(stored) : createProfile();
}

function updateProfile(action) {
  try {
    const current = readProfile();
    if (!action(current)) {
      profile = current;
      render();
      showNotice("当前进度已更新，或此选项暂不可用。");
      return false;
    }
    localStorage.setItem(storageKey, JSON.stringify(current));
    profile = current;
    render();
    return true;
  } catch (error) {
    showNotice(error.message || "存档写入失败，请检查浏览器的存储空间。");
    return false;
  }
}

function activeHero(id) {
  return heroes.find((hero) => hero.id === id);
}

function cardImage(id) {
  return "./image/card/" + id + ".png";
}

function labelFor(id) {
  return (tactics[id] ?? skills[id] ?? items[id]).name;
}

function heroPortrait(hero, display = "") {
  return `<img class="portrait ${display}" src="${portraitPath(hero.id)}" alt="" draggable="false">`;
}

function renderHome() {
  const hero = activeHero(selection);
  return `
    <section class="hero">
      <div class="hero-text">
        <p class="eyebrow"><span></span> 单人征程</p>
        <h1>山河图<span> · 妖</span></h1>
        <p class="hero-description">携一卷战法入山，走过三章，寻九尾真身。</p>
        <div class="button-row hero-actions">
          <button class="button primary" data-action="begin">开始征程 <span aria-hidden="true">›</span></button>
          <span class="hero-selection">普通 1 <i></i> ${hero.name} <i></i> ${tactics[initial].name}</span>
        </div>
      </div>
    </section>
    <section class="hero-picker" aria-labelledby="pick-title">
      <div class="section-head">
        <div><h2 id="pick-title">选择武将</h2></div>
        <label class="select-label">初始战法
          <select id="initial-tactic">
            ${profile.unlocked.map((id) => `<option value="${id}" ${id === initial ? "selected" : ""}>${tactics[id].name}</option>`).join("")}
          </select>
        </label>
      </div>
      <div class="hero-grid">
        ${heroes.map((entry) => `
          <button class="hero-card" data-action="hero" data-value="${entry.id}" aria-pressed="${entry.id === selection}">
            ${heroPortrait(entry)}
            <span class="hero-shade"></span>
            <span class="faction" data-group="${entry.group}">${entry.group}</span>
            <span class="hero-caption">
              <strong>${entry.name}</strong>
              <small>${entry.skills}</small>
            </span>
          </button>`).join("")}
      </div>
    </section>`;
}

function progress(run) {
  return `<ol class="chapter-bar" aria-label="章节进度">
    ${chapters.map((chapter, index) => `
      <li class="${index === run.chapter ? "current" : index < run.chapter ? "completed" : ""}">
        <span class="chapter-dot">${index < run.chapter ? "✓" : ["一", "二", "三"][index]}</span>
        <span><small>第${["一", "二", "三"][index]}章</small><strong>${chapter.name}</strong></span>
      </li>`).join("")}
  </ol>`;
}

function nodeCard(node, state) {
  const label = kindInfo[node.kind];
  const isActive = state === "available";
  const opponent = node.enemies && enemies[node.enemies[0]];
  return `
    <button class="node ${state} ${node.kind}" data-action="node" data-value="${node.id}" ${isActive ? "" : "disabled"}>
      <span class="node-seal">${state === "done" ? "✓" : label.mark}</span>
      <span class="node-name"><small>${label.label}</small><strong>${node.name}</strong>
      ${opponent && isActive ? `<span class="node-detail">${opponent.hp} 体力${node.enemies.length > 1 ? " · 多名敌人" : ""}</span>` : ""}</span>
    </button>`;
}

function buildRow(run, chapter) {
  return `<div class="route-grid">${chapter.columns.map((column, index) => `
    <div class="route-column">${column.map((node) => {
      const state = run.route.includes(node.id) ? "done"
        : node.id === run.pending?.id ? "selected" : !run.pending && index === run.step ? "available" : "locked";
      return nodeCard(node, state);
    }).join("")}</div>`).join("")}</div>`;
}

function tagGroup(title, entries, empty, descriptions) {
  return `<div class="tag-group"><h3>${title}</h3><div>${entries.length ? entries.map((id) => `
    <details class="tag-details"><summary>${labelFor(id)}</summary><p>${descriptions[id].effect}</p></details>`).join("") : `<span class="muted">${empty}</span>`}</div></div>`;
}

function loadout(run) {
  const hero = activeHero(run.hero);
  return `<aside class="loadout panel">
    <div class="run-hero">${heroPortrait(hero)}<div><h3>${hero.name}</h3>
      <span><strong class="health">${run.hp}/${run.maxHp}</strong> 体力</span>
      <span><strong class="copper">${run.coins}</strong> 铜钱</span></div>
    </div>
    ${tagGroup("战法", run.tactics, "暂无", tactics)}
    ${tagGroup("额外技能 " + run.skills.length + "/" + run.slots, run.skills, "空槽", skills)}
    ${tagGroup("起手物资", run.kit, "暂无", items)}
    ${run.ally ? `<div class="tag-group"><h3>同伴</h3><span class="pill">${ally.name}</span></div>` : ""}
  </aside>`;
}

function offerCard(button, heading, text, category, image = "") {
  return `<article class="offer">
    <div class="offer-title">${image ? `<img src="${image}" alt="">` : ""}
      <span><small>${category}</small><strong>${heading}</strong></span>
    </div>
    <p>${text}</p>${button}
  </article>`;
}

function replaceSkill(run) {
  if (run.skills.length < run.slots) return "";
  return `<label class="select-label replace">替换已学技能
    <select id="replace-skill">${run.skills.map((id) => `<option value="${id}">${skills[id].name}</option>`).join("")}</select>
  </label>`;
}

function rewardPanel(run, node) {
  const type = { gear: "装备", skill: "技能", tactic: "战法" }[node.reward];
  return `<section class="panel node-panel">
    <div class="section-head"><div><p class="eyebrow">战役告捷</p><h2>选择一份奖励</h2></div><span class="pill">+${node.coins} 铜钱</span></div>
    ${node.reward === "skill" ? replaceSkill(run) : ""}
    <div class="offer-grid">
      ${run.pending.choices.map((id) => {
        const description = itemDescription(node.reward, id);
        const always = node.reward === "gear" && run.kit.some((owned) => items[owned].slot === items[id].slot);
        return offerCard(`<button class="button secondary" data-action="reward" data-value="${id}">${always ? "替换装备" : "领取"}</button>`,
          description.name, description.effect, type, node.reward === "gear" ? cardImage(id) : "");
      }).join("")}
      ${offerCard('<button class="button secondary" data-action="reward" data-value="coins">领取铜钱</button>',
        "铜钱 × 70", "可在集市购买装备或起手牌。", "铜钱")}
    </div>
  </section>`;
}

function shopPanel(run, node) {
  return `<section class="panel node-panel">
    <div class="section-head"><div><p class="eyebrow">集市</p><h2>${node.name}</h2></div>
      <span class="pill">${run.coins} 铜钱</span></div>
    <div class="offer-grid">${node.stock.map((id) => {
      const item = items[id];
      const acquired = run.kit.includes(id) || run.pending.bought.includes(id);
      const canBuy = run.coins >= item.price && !acquired;
      const replacement = item.slot && run.kit.some((owned) => items[owned].slot === item.slot);
      const label = acquired ? "已获得" : canBuy ? (replacement ? "买入并替换" : "购入") : "铜钱不足";
      return offerCard(`<button class="button secondary" data-action="buy" data-value="${id}" ${canBuy ? "" : "disabled"}>${label} · ${item.price}</button>`,
        item.name, item.effect, item.special ? "特殊装备" : item.category, cardImage(id));
    }).join("")}</div>
    <div class="panel-actions button-row"><button class="button primary" data-action="shop-done">离开集市</button></div>
  </section>`;
}

function eventPanel(run, node) {
  const event = events[node.event];
  return `<section class="panel node-panel">
    <p class="eyebrow">奇遇</p><h2>${node.name}</h2><p class="panel-intro">${event.text}</p>
    ${event.choices.some((choice) => choice.grant.skill) ? replaceSkill(run) : ""}
    <div class="offer-grid">${event.choices.map((choice, index) => offerCard(
      `<button class="button secondary" data-action="event" data-value="${index}">选择</button>`, choice.label, choice.effect, "选项"
    )).join("")}</div>
  </section>`;
}

function campPanel(run, node) {
  return `<section class="panel node-panel">
    <p class="eyebrow">营地</p><h2>${node.name}</h2>
    <div class="offer-grid">
      ${offerCard('<button class="button secondary" data-action="camp" data-value="heal">歇息</button>',
        "养伤", "回复至多 3 点体力。当前体力 " + run.hp + "/" + run.maxHp + "。", "体力")}
      ${offerCard(`<button class="button secondary" data-action="camp" data-value="slot" ${run.slots >= 4 ? "disabled" : ""}>修习</button>`,
        "开辟技能槽", "额外技能槽增加一个，上限为四个。", "技能")}
    </div>
  </section>`;
}

function pendingPanel(run) {
  const pending = run.pending;
  if (!pending) return "";
  const node = encounters[pending.id];
  if (pending.state === "reward") return rewardPanel(run, node);
  if (pending.state === "shop") return shopPanel(run, node);
  if (pending.state === "event") return eventPanel(run, node);
  if (pending.state === "camp") return campPanel(run, node);
  const lost = pending.state === "lost";
  return `
    <section class="panel node-panel">
      <p class="eyebrow">${lost ? "挑战失利" : kindInfo[node.kind].label}</p>
      <h2>${node.name}</h2>
      <p class="panel-intro">${lost ? "从本场战斗开始前的状态再战，或结算本趟征程。" : kindInfo[node.kind].note + "。"}</p>
      <div class="button-row">
        <button class="button primary" data-action="${lost ? "retry" : "fight"}">${lost ? "重整再战" : "进入牌局"}</button>
        ${lost ? '<button class="button secondary" data-action="end">结算征程</button>' : ""}
      </div>
    </section>`;
}

function renderMap(run) {
  const chapter = chapters[run.chapter];
  return `
    ${progress(run)}
    <section class="chapter-hero">
      <p class="eyebrow">普通 1</p><h1>${chapter.name}</h1><p>${chapter.description}</p>
    </section>
    <div class="journey">
      <div>
        ${pendingPanel(run)}
        <section class="panel route-panel" aria-label="征程路线">
          <div class="section-head"><h2>行进路线</h2><span class="muted">${run.pending ? "先完成当前节点" : "从亮起的节点中选一个"}</span></div>
          ${buildRow(run, chapter)}
        </section>
      </div>
      ${loadout(run)}
    </div>
    <button class="text-button abandon" data-action="end">结束征程</button>`;
}

function renderOutcome(run) {
  return `<section class="hero outcome">
    <div class="hero-text">
      <p class="eyebrow"><span></span> 普通 1 · 征程结算</p>
      <h1>${run.outcome.victory ? "妖境已破" : "征程结束"}</h1>
      <p class="hero-description">${activeHero(run.hero).name} · 完成 ${run.chapter} 章 · 获得 ${run.outcome.books} 图册</p>
      <div class="button-row">
        <button class="button primary" data-action="outcome-tactics">用图册解锁战法</button>
        <button class="button secondary" data-action="retire">返回征程</button>
      </div>
    </div>
  </section>`;
}

function renderTactics() {
  return `<section class="subhead"><p class="eyebrow">征程养成</p><h1>战法</h1>
    <p>用图册解锁初始战法。每趟征程开局可带一种。</p></section>
    <div class="tactic-grid">${Object.entries(tactics).filter(([id, tactic]) => id === "ready" || tactic.cost).map(([id, tactic]) => {
      const unlocked = profile.unlocked.includes(id);
      const canUnlock = !unlocked && profile.books >= tactic.cost && (!tactic.requires || profile.unlocked.includes(tactic.requires));
      const requirements = tactic.requires ? " · 前置 " + tactics[tactic.requires].name : "";
      return offerCard(`<button class="button ${canUnlock ? "primary" : "secondary"}" data-action="unlock" data-value="${id}" ${canUnlock ? "" : "disabled"}>${unlocked ? "已解锁" : "解锁 · " + tactic.cost + " 图册"}</button>`,
        tactic.name, tactic.effect + (unlocked ? "" : requirements), unlocked ? "可携带" : "可解锁");
    }).join("")}</div>`;
}

function renderPile() {
  const stats = pile ? `<div class="pile-stats">
    <div><strong>${pile.standard + pile.war}</strong><span>标准与军争</span></div>
    <div><strong>${pile.national}</strong><span>国战加入</span></div>
    <div><strong>${pile.standard + pile.war + pile.national}</strong><span>常规摸牌堆</span></div>
  </div>` : "";
  return `<section class="subhead"><p class="eyebrow">牌局规则</p><h1>征程牌库</h1>
    <p>标准与军争作为底牌，叠加六种能在这套牌局里结算的国战牌。</p></section>
    ${stats}
    <div class="pile-panels">
      <section class="panel node-panel"><h2>国战加入</h2>
        <div class="card-grid">${Object.entries(nationalCards).map(([id, title]) => `
          <div><img src="${cardImage(id)}" alt=""><strong>${title}</strong><span>${pile?.cards[id] ?? "—"} 张</span></div>`).join("")}</div>
      </section>
      <section class="panel node-panel"><h2>特殊装备</h2>
        <p>从奖励和集市取得，每场开局带入牌桌。</p>
        ${Object.entries(items).filter(([, item]) => item.special).map(([id, item]) => `
          <div class="special-item"><img src="${cardImage(id)}" alt=""><div><strong>${item.name}</strong><p>${item.effect}</p></div></div>`).join("")}
      </section>
    </div>`;
}

function render() {
  const run = profile.run;
  if (!profile.unlocked.includes(initial)) initial = "ready";
  document.querySelector("#books").textContent = profile.books;
  document.querySelectorAll("nav [data-page]").forEach((button) => {
    if (button.dataset.page === page) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (page === "tactics") app.innerHTML = renderTactics();
  else if (page === "pile") app.innerHTML = renderPile();
  else if (run?.outcome) app.innerHTML = renderOutcome(run);
  else if (run) app.innerHTML = renderMap(run);
  else app.innerHTML = renderHome();
}

function openBattle() {
  if (activeBattle) return;
  const state = makeBattle(profile.run);
  if (!state) return;
  try {
    sessionStorage.setItem(battleKey, JSON.stringify(state));
  } catch {
    showNotice("浏览器无法保存本场状态。");
    return;
  }
  const frame = document.createElement("iframe");
  frame.title = "无名杀牌局";
  frame.src = "./shanhetu-battle.html";
  document.querySelector("#battle-name").textContent = encounters[state.node].name;
  battleStatus.textContent = "正在载入牌局…";
  document.querySelector("#forfeit").disabled = true;
  battleScreen.hidden = false;
  document.body.classList.add("in-battle");
  const check = setTimeout(() => {
    battleStatus.textContent = "载入较慢，可返回地图后重新进入";
  }, 22000);
  activeBattle = { frame, token: state.token, check, ready: false };
  battleContent.replaceChildren(frame);
}

function closeBattle() {
  clearTimeout(activeBattle?.check);
  activeBattle = null;
  battleContent.replaceChildren();
  battleScreen.hidden = true;
  document.body.classList.remove("in-battle");
  sessionStorage.removeItem(battleKey);
}

function showSettlement() {
  closeBattle();
  page = "campaign";
  render();
  app.querySelector(".node-panel, .outcome")?.scrollIntoView({ block: "nearest" });
}

window.addEventListener("message", (event) => {
  if (!activeBattle || event.origin !== location.origin || event.source !== activeBattle.frame.contentWindow) return;
  const data = event.data;
  if (!data || typeof data.type !== "string") return;
  if (data.type === "shanhetu:error") {
    clearTimeout(activeBattle.check);
    battleStatus.textContent = data.message;
  }
  if (data.token !== activeBattle.token) return;
  if (data.type === "shanhetu:ready") {
    clearTimeout(activeBattle.check);
    activeBattle.ready = true;
    battleStatus.textContent = matchMedia("(orientation: portrait) and (max-width: 640px)").matches ? "横屏可获得更宽的牌桌" : "";
    document.querySelector("#forfeit").disabled = false;
  }
  if (data.type === "shanhetu:result") {
    if (updateProfile((current) => settleBattle(current, data))) showSettlement();
    else closeBattle();
  }
});

function activatePage(next) {
  page = next;
  render();
  window.scrollTo(0, 0);
}

function exportSave() {
  const data = JSON.stringify(profile, null, 2);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  link.download = "山河图-存档.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  showNotice("存档已导出。");
}

saveFile.addEventListener("change", async () => {
  const file = saveFile.files[0];
  saveFile.value = "";
  if (!file) return;
  try {
    if (file.size > 262144) throw new Error("这份文件不像山河图存档。");
    const imported = parseProfile(await file.text());
    if ((profile.completed || profile.run) && !confirm("导入会替换本设备的当前存档，继续吗？")) return;
    localStorage.setItem(storageKey, JSON.stringify(imported));
    profile = imported;
    saves.close();
    activatePage("campaign");
    showNotice("已恢复存档。");
  } catch (error) {
    showNotice(error instanceof SyntaxError ? "无法读取这份 JSON 存档。" : error.message);
  }
});

document.addEventListener("change", (event) => {
  if (event.target.id === "initial-tactic" && profile.unlocked.includes(event.target.value)) {
    initial = event.target.value;
    render();
    document.querySelector("#initial-tactic")?.focus();
  }
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  const { action, value, page: next } = button.dataset;
  if (next) return activatePage(next);
  const replaced = document.querySelector("#replace-skill")?.value;
  switch (action) {
    case "hero":
      selection = value;
      render();
      app.querySelector(`[data-value="${selection}"]`)?.focus({ preventScroll: true });
      break;
    case "begin":
      if (updateProfile((current) => beginRun(current, selection, initial))) window.scrollTo(0, 0);
      break;
    case "node":
      if (updateProfile((current) => chooseNode(current.run, value))) {
        if (encounters[value].enemies) openBattle();
        else app.querySelector(".node-panel")?.scrollIntoView({ block: "nearest" });
      }
      break;
    case "fight": openBattle(); break;
    case "back-from-battle": closeBattle(); break;
    case "forfeit":
      if (activeBattle?.ready && confirm("结束这场牌局并判负？")) {
        if (updateProfile((current) => settleBattle(current, { token: activeBattle.token, won: false, hp: 0 }))) showSettlement();
      }
      break;
    case "retry":
      if (updateProfile((current) => retryBattle(current.run))) openBattle();
      break;
    case "reward": updateProfile((current) => takeReward(current.run, value, replaced)); break;
    case "buy": updateProfile((current) => purchase(current.run, value)); break;
    case "shop-done": updateProfile((current) => leaveShop(current.run)); break;
    case "event": updateProfile((current) => takeEventChoice(current.run, Number(value), replaced)); break;
    case "camp": updateProfile((current) => useCamp(current.run, value)); break;
    case "end":
      if (confirm("结束本趟征程并结算已完成的章节？")) updateProfile(endRun);
      break;
    case "retire": updateProfile(retireRun); break;
    case "outcome-tactics":
      if (updateProfile(retireRun)) activatePage("tactics");
      break;
    case "unlock": updateProfile((current) => unlockTactic(current, value)); break;
    case "saves": saves.showModal(); break;
    case "close-saves": saves.close(); break;
    case "export": exportSave(); break;
    case "select-file": saveFile.click(); break;
    default: break;
  }
});

window.addEventListener("storage", (event) => {
  if (event.key !== storageKey) return;
  try {
    profile = readProfile();
    render();
  } catch {
    showNotice("另一张页面的存档发生变化。");
  }
});

render();
fetch("./shanhetu/pile.json").then((response) => response.ok ? response.json() : null).then((data) => {
  pile = data;
  if (page === "pile") render();
}).catch(() => {});
