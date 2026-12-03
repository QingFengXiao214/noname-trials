import { game, lib } from "../noname.js";
import entries from "../roster-data.mjs";
import { pack as nation } from "./guozhan/src/character/index.js";
import nationSkills from "./guozhan/src/skill/index.js";
import nationText from "./guozhan/src/translate/index.js";
import nationCards from "./guozhan/src/card/index.js";
import { PlayerGuozhan } from "./guozhan/src/patch/player.js";
import { GetGuozhan } from "./guozhan/src/patch/get.js";
import { carryOutJunling, chooseJunlingControl, chooseJunlingFor } from "./guozhan/src/patch/content.js";

const national = entries.filter((hero) => hero.pack === "guozhan");

export const nationalCharacters = Object.fromEntries(national.map(({ id, portrait }) => {
  const character = nation[id];
  character.img = portrait;
  return [id, character];
}));

export const nationalSkills = Object.fromEntries(Object.entries(nationSkills).filter(([id]) => !id.startsWith("_")));
nationalSkills.fengyin_vice = { ...nationalSkills.fengyin_vice, skillBlocker: () => false };
export const nationalCommandCards = nationCards;
export const nationalTexts = Object.fromEntries([
  ...national.map(({ id, name }) => [id, name]),
  ...[...Object.keys(nationalSkills), ...Object.keys(nationCards)].flatMap((id) =>
    [id, id + "_info", id + "_append", id + "_bg"].filter((key) => typeof nationText[key] === "string").map((key) => [key, nationText[key]])),
]);

export const pveContent = { chooseJunlingFor, chooseJunlingControl, carryOutJunling };
export const pveGet = { junlingEffect: GetGuozhan.prototype.junlingEffect, guozhanRank: GetGuozhan.prototype.guozhanRank };

export const pvePlayer = {
  chooseJunlingFor: PlayerGuozhan.prototype.chooseJunlingFor,
  chooseJunlingControl: PlayerGuozhan.prototype.chooseJunlingControl,
  carryOutJunling: PlayerGuozhan.prototype.carryOutJunling,
  siege: PlayerGuozhan.prototype.siege,
  sieged: PlayerGuozhan.prototype.sieged,
  inline: PlayerGuozhan.prototype.inline,
  sameIdentityAs(other) {
    return this.side === other.side;
  },
  differentIdentityFrom(other) {
    return this.side !== other.side;
  },
  getGuozhanGroup() {
    return this.group;
  },
  hasMainCharacter() {
    return Boolean(this.name1);
  },
  hasViceCharacter() {
    return false;
  },
  checkMainSkill(id) {
    return lib.character[this.name1]?.skills.includes(id) ?? false;
  },
  checkViceSkill(id) {
    return this.checkMainSkill(id);
  },
  removeMaxHp(amount = 1) {
    this.maxHp = Math.max(1, this.maxHp - amount);
    this.hp = Math.min(this.hp, this.maxHp);
    this.update();
  },
  changeVice() {
    // A single-general encounter has no deputy slot to replace.
    const event = game.createEvent("pveNoDeputy", false);
    event.player = this;
    event.setContent(async () => {});
    return event;
  },
  mayChangeVice() {
    return this.changeVice();
  },
  removeCharacter(slot) {
    if (slot === 0) this.disableSkill("pve_removed_general", lib.character[this.name1]?.skills ?? []);
  },
  hideCharacter() {},
  viewCharacter() {},
  transCharacter() {},
  wontYe() {
    return this.side === true;
  },
};

export function useRosterPortraits() {
  for (const { id, portrait } of entries) {
    if (lib.character[id]) lib.character[id].img = portrait;
  }
}
