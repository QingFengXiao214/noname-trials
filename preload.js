import path from "./vendor/pnpm/path-browserify-esm@1.0.6/node_modules/path-browserify-esm/index.esm.js";

const modes = {
  shanhetu: { name: "山河图·妖", page: "./shanhetu.html", error: "shanhetu:error", back: "请返回地图" },
  beasttrials: { name: "神兽试炼", page: "./shenshou.html", error: "beasttrials:error", back: "请返回试炼" },
};

export default function preload({ game, lib }) {
  const id = document.documentElement.dataset.gameMode;
  if (!Object.hasOwn(modes, id)) throw new Error("无法识别牌局模式。");
  const mode = modes[id];
  lib.path = path;
  lib.configprefix = "noname_hall_" + id + "_";
  lib.mode[id] = { name: mode.name, config: {} };
  game.checkFile = (_name, callback) => callback(0);
  game.getFileList = (_directory, callback) => callback([], []);
  game.open = (url) => window.open(url, "_blank", "noopener");
  game.exit = () => {
    if (window === window.parent) location.replace(mode.page);
    else window.parent.postMessage({ type: mode.error, message: mode.back + "。首次进入牌局需要确认无名杀的开源提示。" }, location.origin);
  };
}
