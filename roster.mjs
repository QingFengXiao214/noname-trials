import entries from "./roster-data.mjs";

export const packs = {
  standard: "标准",
  shenhua: "神话再临",
  guozhan: "国战",
  refresh: "界限突破",
  extra: "神将",
};
export const factions = { wei: "魏", shu: "蜀", wu: "吴", qun: "群", jin: "晋", shen: "神", ye: "野" };
export const roster = Object.fromEntries(entries.map((hero) => [hero.id, hero]));
export const portraitOf = (id) => "./" + roster[id].portrait;
const storageKey = "noname-hall.generals";
const pageSize = 18;
const all = entries.map((hero) => hero.id);

export function heroPool() {
  try {
    const pool = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(pool)) return [...new Set(pool.filter((id) => Object.hasOwn(roster, id)))];
  } catch {
    // Use the full roster if storage is unavailable.
  }
  return all.slice();
}

export function drawHeroes(count, excluded = []) {
  const pool = heroPool().filter((id) => !excluded.includes(id));
  for (let end = pool.length - 1; end > 0; end--) {
    const index = Math.floor(Math.random() * (end + 1));
    [pool[index], pool[end]] = [pool[end], pool[index]];
  }
  return pool.slice(0, count);
}

export function heroTile(id) {
  const hero = roster[id];
  return '<img src="' + portraitOf(id) + '" alt="" decoding="async">' +
    '<span><strong>' + hero.name + '</strong><small>' +
    (factions[hero.group] ?? hero.group) + ' · ' + packs[hero.pack] + ' · ' + hero.health + ' 体力</small>' +
    '<small>' + hero.skills + '</small></span>';
}

export function openRoster({ title, exclude = [], onPick, onSave }) {
  const managing = Boolean(onSave);
  const enabled = new Set(heroPool());
  const dialog = document.createElement("dialog");
  dialog.className = managing ? "roster-dialog manage" : "roster-dialog";
  dialog.setAttribute("aria-label", title);
  dialog.innerHTML = '<div class="roster-heading"><h2>' + title + '</h2><button type="button" data-roster="close">关闭</button></div>' +
    '<div class="roster-filters">' +
    '<input type="search" aria-label="搜索武将" placeholder="搜索武将或技能" autofocus>' +
    '<select id="roster-pack" aria-label="武将包"><option value="">所有武将包</option>' +
    Object.entries(packs).map(([id, name]) => '<option value="' + id + '">' + name + '</option>').join("") +
    '</select><select id="roster-group" aria-label="势力"><option value="">所有势力</option>' +
    Object.entries(factions).map(([id, name]) => '<option value="' + id + '">' + name + '</option>').join("") +
    '</select></div>' +
    (managing ? '<div class="roster-bulk"><button data-roster="enable">启用筛选结果</button><button data-roster="disable">移除筛选结果</button><button data-roster="only">仅保留筛选结果</button><button data-roster="all">恢复全部</button></div>' : "") +
    '<div class="roster-list"></div><div class="roster-footer"><span class="roster-count" aria-live="polite"></span>' +
    '<div><button data-roster="previous">上一页</button><button data-roster="next">下一页</button>' +
    (managing ? '<button class="roster-confirm" data-roster="save">保存将池</button>' : "") + '</div></div>';
  const search = dialog.querySelector("input");
  const pack = dialog.querySelector("#roster-pack");
  const group = dialog.querySelector("#roster-group");
  const list = dialog.querySelector(".roster-list");
  let page = 0;

  function matches() {
    const term = search.value.trim().toLowerCase();
    return entries.filter((entry) =>
      (managing || enabled.has(entry.id) && !exclude.includes(entry.id)) &&
      (!pack.value || entry.pack === pack.value) && (!group.value || entry.group === group.value) &&
      (!term || [entry.name, entry.skills, entry.id].some((value) => value.toLowerCase().includes(term)))
    );
  }

  function draw() {
    const found = matches();
    const pages = Math.max(1, Math.ceil(found.length / pageSize));
    page = Math.max(0, Math.min(pages - 1, page));
    const shown = found.slice(page * pageSize, (page + 1) * pageSize);
    list.innerHTML = shown.map((entry) =>
      '<button class="roster-entry" data-hero="' + entry.id + '"' +
      (managing ? ' aria-pressed="' + enabled.has(entry.id) + '"' : "") + '>' + heroTile(entry.id) + '</button>'
    ).join("") || '<p class="roster-empty">没有符合条件的武将。</p>';
    const count = managing ? "已启用 " + enabled.size + " / " + all.length + " · " : "";
    dialog.querySelector(".roster-count").textContent = count + found.length + " 个结果 · " + (page + 1) + " / " + pages + " 页";
    dialog.querySelector('[data-roster="previous"]').disabled = page === 0;
    dialog.querySelector('[data-roster="next"]').disabled = page + 1 >= pages;
    if (managing) dialog.querySelector('[data-roster="save"]').disabled = enabled.size === 0;
  }

  dialog.addEventListener("input", () => {
    page = 0;
    draw();
  });
  dialog.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { hero, roster: action } = button.dataset;
    if (hero) {
      if (!managing) {
        dialog.close();
        onPick(hero);
        return;
      }
      if (enabled.has(hero)) enabled.delete(hero);
      else enabled.add(hero);
      draw();
      list.querySelector('[data-hero="' + hero + '"]')?.focus({ preventScroll: true });
      return;
    }
    if (action === "close") return dialog.close();
    if (action === "save") {
      try {
        localStorage.setItem(storageKey, JSON.stringify([...enabled]));
        dialog.close();
        onSave([...enabled]);
      } catch {
        dialog.querySelector(".roster-count").textContent = "当前浏览器无法保存将池。";
      }
      return;
    }
    if (action === "previous") page--;
    if (action === "next") page++;
    if (action === "all") all.forEach((id) => enabled.add(id));
    if (action === "only") enabled.clear();
    if (action === "enable" || action === "only") matches().forEach(({ id }) => enabled.add(id));
    if (action === "disable") matches().forEach(({ id }) => enabled.delete(id));
    draw();
    list.scrollTop = 0;
  });
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  document.body.append(dialog);
  draw();
  dialog.showModal();
}
