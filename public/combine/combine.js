/* RF NEVERMIND — Combine Guide (public/combine/combine.js)
   Data-driven: all combinations are rendered from the COMBOS array below.
   Icons come from the NVM icon system in webnvm:
   public/icons/<category>/<icon>.png  (icon number = DB index, never item code).
   - weapon/shield icons: the Normal item's own icon (B/C/D results share it).
   - resource icons: Flawless Metallic Crystal 346, Mega Energy Core 347,
     processed ores (Newtalian 20, Protalrous 15, Crotalian 16, Baytalrous 11,
     Setalian 19, Dutalrous 14) and "Lv. 65/67/70 Type B/C/D Weapon Recipe"
     recipe items (icons 330-337, from ResourceItem.xlsx).
   - ore icons (raw colored ores for the Processing source lines):
     Black +1/+2/+3 = 15/14/13, Blue = 3/2/1, Green = 12/11/10,
     Red = 6/5/4, Yellow = 9/8/7.
   DATA SOURCE (2026-11-28): live CombineTable2.xlsx
   (Database/gu_in/ItemCombine.edf), links resolved via the link table,
   names + icons resolved from WeaponItem.xlsx / ResourceItem.xlsx.
   +level/Slot variations are collapsed: one entry per (weapon, level, route).
   Fail returns the input with the same + and slots; success is +0, 7 Slots.
   Gatling + Flame Launcher use their own weapon code as Material1
   (not a link code) — they are alone in their ore family
   (Motalian+Niotalrous, Tutalian+Teitalrous), so no link is needed.
   Their results are direct weapon codes too (not link results).
   Shield entries are still from the old guide
   (pending the shield pass from the Excel).
   NO item codes are published here: the public sees names + icons only.
   v2 (2026-11-28): redesign — centered hero, icon tiles, gradient modal header.
   The modal is moved to <body> on open: inside the article an ancestor
   transform breaks position:fixed and the dialog lands cut off. Its CSS
   is scoped under its own id #nvm-combine-modal, so the move is safe.
*/
(function () {
  "use strict";
  var ICON_BASE = "https://raw.githubusercontent.com/rizqunbw/webnvm/main/public/icons/";
  var FLAWLESS_ICON = 346; /* Flawless Metallic Crystal (resource) */
  var MEC_ICON = 347;      /* Mega Energy Core (resource) */

  function iconUrl(cat, n) {
    return ICON_BASE + cat + "/" + n + ".png";
  }
  function money(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function pct(n) {
    /* keep 4.8 as "4.8", 97 as "97" (no trailing .0) */
    return String(Math.round(n * 10) / 10);
  }

  var COMBOS = [{"id":"w-beam-saber-65","cat":"weapon","base":"Beam Saber","level":65,"race":"all","name":"Saint Beam Saver","icon":228,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Saint Beam Saver [Rare B]","D":"Saint Beam Saber [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-beam-sword-65","cat":"weapon","base":"Beam Sword","level":65,"race":"all","name":"Saint Beam Sword","icon":229,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Saint Beam Sword [Rare B]","D":"Saint Beam Sword [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-bulova-65","cat":"weapon","base":"Bulova","level":65,"race":"all","name":"Saint Burova","icon":230,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Saint Burova [Rare B]","D":"Saint Bulova [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-beam-pressure-65","cat":"weapon","base":"Beam Pressure","level":65,"race":"all","name":"Saint Beam Pressure","icon":231,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Saint Beam Pressure [Rare B]","D":"Saint Beam Pressure [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-lance-65","cat":"weapon","base":"Lance","level":65,"race":"all","name":"Saint Lance","icon":232,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Saint Lance [Rare B]","D":"Saint Lance [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-staff-65","cat":"weapon","base":"Staff","level":65,"race":"belcor","name":"Saint Staff","icon":237,"iconCat":"weapon","oreA":{"name":"Crotalian","icon":16,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"oreB":{"name":"Baytalrous","icon":11,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Saint Staff [Rare B]","D":"Saint Staff [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-grenade-launcher-65","cat":"weapon","base":"Grenade Launcher","level":65,"race":"acc","name":"Saint Granade Launcher","icon":238,"iconCat":"weapon","oreA":{"name":"Crotalian","icon":16,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"oreB":{"name":"Baytalrous","icon":11,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Saint Granade Launcher [Rare B]","D":"Saint Grenade Launcher [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-gatling-65","cat":"weapon","base":"Gatling","level":65,"race":"acc","name":"Saint Gettling","icon":234,"iconCat":"weapon","oreA":{"icon":17,"color":"Red","raw":{"1":6,"2":5,"3":4},"name":"Motalian"},"oreB":{"icon":12,"color":"Red","raw":{"1":6,"2":5,"3":4},"name":"Niotalrous"},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Saint Gettling [Rare B]","D":"Saint Gatling [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-launcher-65","cat":"weapon","base":"Flame Launcher","level":65,"race":"acc","name":"Saint Frame Launcher","icon":235,"iconCat":"weapon","oreA":{"icon":18,"color":"Yellow","raw":{"1":9,"2":8,"3":7},"name":"Tutalian"},"oreB":{"icon":13,"color":"Yellow","raw":{"1":9,"2":8,"3":7},"name":"Teitalrous"},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Saint Frame Launcher [Rare B]","D":"Saint Flame Launcher [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-siege-bow-65","cat":"weapon","base":"Siege Bow","level":65,"race":"all","name":"Saint Siege Bow","icon":233,"iconCat":"weapon","oreA":{"name":"Setalian","icon":19,"color":"Green","raw":{"1":12,"2":11,"3":10}},"oreB":{"name":"Dutalrous","icon":14,"color":"Green","raw":{"1":12,"2":11,"3":10}},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Saint Siege Bow [Rare B]","D":"Saint Siege Bow [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-wing-65","cat":"weapon","base":"Wing","level":65,"race":"all","name":"Saint Wing","icon":236,"iconCat":"weapon","oreA":{"name":"Setalian","icon":19,"color":"Green","raw":{"1":12,"2":11,"3":10}},"oreB":{"name":"Dutalrous","icon":14,"color":"Green","raw":{"1":12,"2":11,"3":10}},"mat":{"flawless":150,"mec":14,"ore":150,"fee":2500000000},"chances":{"ore":{"fail":79.0,"B":20.0,"D":1.0},"recipe":{"B":40.0,"D":8.0}},"results":{"B":"Intense Saint Wing","D":"Saint Wing [Rare D]"},"recipeIcons":{"B":330,"D":331}},{"id":"w-beam-saber-67","cat":"weapon","base":"Beam Saber","level":67,"race":"all","name":"Advanced Saint Beam Saber","icon":228,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Beam Saber","C":"Strong Advanced Saint Beam Saber [Type C]","D":"Advanced Saint Beam Saber [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-beam-sword-67","cat":"weapon","base":"Beam Sword","level":67,"race":"all","name":"Advanced Saint Beam Sword","icon":229,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Beam Sword","C":"Strong Advanced Saint Beam Sword [Type C]","D":"Advanced Saint Beam Sword [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-bulova-67","cat":"weapon","base":"Bulova","level":67,"race":"all","name":"Advanced Saint Bulova","icon":230,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Bulova","C":"Strong Advanced Saint Bulova [Type C]","D":"Advanced Saint Bulova [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-beam-pressure-67","cat":"weapon","base":"Beam Pressure","level":67,"race":"all","name":"Advanced Saint Beam Pressure","icon":231,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Beam Pressure","C":"Strong Advanced Saint Beam Pressure [Type C]","D":"Advanced Saint Beam Pressure [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-lance-67","cat":"weapon","base":"Lance","level":67,"race":"all","name":"Advanced Saint Lance","icon":232,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Lance","C":"Strong Advanced Saint Lance [Type C]","D":"Advanced Saint Lance [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-staff-67","cat":"weapon","base":"Staff","level":67,"race":"belcor","name":"Advanced Saint Staff","icon":237,"iconCat":"weapon","oreA":{"name":"Crotalian","icon":16,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"oreB":{"name":"Baytalrous","icon":11,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Staff","C":"Strong Advanced Saint Staff [Type C]","D":"Advanced Saint Staff [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-grenade-launcher-67","cat":"weapon","base":"Grenade Launcher","level":67,"race":"acc","name":"Advanced Saint Grenade Launcher","icon":238,"iconCat":"weapon","oreA":{"name":"Crotalian","icon":16,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"oreB":{"name":"Baytalrous","icon":11,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Grenade Launcher","C":"Strong Advanced Saint Grenade Launcher [Type C]","D":"Advanced Saint Grenade Launcher [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-gatling-67","cat":"weapon","base":"Gatling","level":67,"race":"acc","name":"Advanced Saint Gatling","icon":234,"iconCat":"weapon","oreA":{"icon":17,"color":"Red","raw":{"1":6,"2":5,"3":4},"name":"Motalian"},"oreB":{"icon":12,"color":"Red","raw":{"1":6,"2":5,"3":4},"name":"Niotalrous"},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Gatling","C":"Strong Advanced Saint Gatling [Type C]","D":"Advanced Saint Gatling [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-launcher-67","cat":"weapon","base":"Flame Launcher","level":67,"race":"acc","name":"Advanced Saint Flame Launcher","icon":235,"iconCat":"weapon","oreA":{"icon":18,"color":"Yellow","raw":{"1":9,"2":8,"3":7},"name":"Tutalian"},"oreB":{"icon":13,"color":"Yellow","raw":{"1":9,"2":8,"3":7},"name":"Teitalrous"},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Flame Launcher","C":"Strong Advanced Saint Flame Launcher [Type C]","D":"Advanced Saint Flame Launcher [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-siege-bow-67","cat":"weapon","base":"Siege Bow","level":67,"race":"all","name":"Advanced Saint Siege Bow","icon":233,"iconCat":"weapon","oreA":{"name":"Setalian","icon":19,"color":"Green","raw":{"1":12,"2":11,"3":10}},"oreB":{"name":"Dutalrous","icon":14,"color":"Green","raw":{"1":12,"2":11,"3":10}},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Siege Bow","C":"Strong Advanced Saint Siege Bow [Type C]","D":"Advanced Saint Siege Bow [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-wing-67","cat":"weapon","base":"Wing","level":67,"race":"all","name":"Advanced Saint Wing","icon":236,"iconCat":"weapon","oreA":{"name":"Setalian","icon":19,"color":"Green","raw":{"1":12,"2":11,"3":10}},"oreB":{"name":"Dutalrous","icon":14,"color":"Green","raw":{"1":12,"2":11,"3":10}},"mat":{"flawless":200,"mec":21,"ore":200,"fee":3000000000},"chances":{"ore":{"fail":80.0,"B":14.0,"C":5.5,"D":0.5},"recipe":{"B":30.0,"C":15.0,"D":5.0}},"results":{"B":"Intense Advanced Saint Wing","C":"Strong Advanced Saint Wing [Type C]","D":"Advanced Saint Wing [Rare D]"},"recipeIcons":{"B":332,"C":333,"D":334}},{"id":"w-beam-saber-70","cat":"weapon","base":"Beam Saber","level":70,"race":"all","name":"Patron Beam Saber","icon":262,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Beam Saber","C":"Strong Patron Beam Saber [Type C]","D":"Patron Beam Saber [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"w-beam-sword-70","cat":"weapon","base":"Beam Sword","level":70,"race":"all","name":"Patron Beam Sword","icon":263,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Beam Sword","C":"Strong Patron Beam Sword [Type C]","D":"Patron Beam Sword [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"w-bulova-70","cat":"weapon","base":"Bulova","level":70,"race":"all","name":"Patron Bulova","icon":264,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Bulova","C":"Strong Patron Bulova [Type C]","D":"Patron Bulova [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"w-beam-pressure-70","cat":"weapon","base":"Beam Pressure","level":70,"race":"all","name":"Patron Beam Pressure","icon":265,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Beam Pressure","C":"Strong Patron Beam Pressure [Type C]","D":"Patron Beam Pressure [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"w-lance-70","cat":"weapon","base":"Lance","level":70,"race":"all","name":"Patron Lance","icon":266,"iconCat":"weapon","oreA":{"name":"Newtalian","icon":20,"color":"Black","raw":{"1":15,"2":14,"3":13}},"oreB":{"name":"Protalrous","icon":15,"color":"Black","raw":{"1":15,"2":14,"3":13}},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Lance","C":"Strong Patron Lance [Type C]","D":"Patron Lance [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"w-staff-70","cat":"weapon","base":"Staff","level":70,"race":"belcor","name":"Patron Staff","icon":271,"iconCat":"weapon","oreA":{"name":"Crotalian","icon":16,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"oreB":{"name":"Baytalrous","icon":11,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Staff","C":"Strong Patron Staff [Type C]","D":"Patron Staff [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"w-grenade-launcher-70","cat":"weapon","base":"Grenade Launcher","level":70,"race":"acc","name":"Patron Grenade Launcher","icon":272,"iconCat":"weapon","oreA":{"name":"Crotalian","icon":16,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"oreB":{"name":"Baytalrous","icon":11,"color":"Blue","raw":{"1":3,"2":2,"3":1}},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Grenade Launcher","C":"Strong Patron Grenade Launcher [Type C]","D":"Patron Grenade Launcher [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"w-gatling-70","cat":"weapon","base":"Gatling","level":70,"race":"acc","name":"Patron Gatling","icon":268,"iconCat":"weapon","oreA":{"icon":17,"color":"Red","raw":{"1":6,"2":5,"3":4},"name":"Motalian"},"oreB":{"icon":12,"color":"Red","raw":{"1":6,"2":5,"3":4},"name":"Niotalrous"},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Gatling","C":"Strong Patron Gatling [Type C]","D":"Patron Gatling [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"w-launcher-70","cat":"weapon","base":"Flame Launcher","level":70,"race":"acc","name":"Patron Flame Launcher","icon":269,"iconCat":"weapon","oreA":{"icon":18,"color":"Yellow","raw":{"1":9,"2":8,"3":7},"name":"Tutalian"},"oreB":{"icon":13,"color":"Yellow","raw":{"1":9,"2":8,"3":7},"name":"Teitalrous"},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Flame Launcher","C":"Strong Patron Flame Launcher [Type C]","D":"Patron Flame Launcher [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"w-siege-bow-70","cat":"weapon","base":"Siege Bow","level":70,"race":"all","name":"Patron Siege Bow","icon":267,"iconCat":"weapon","oreA":{"name":"Setalian","icon":19,"color":"Green","raw":{"1":12,"2":11,"3":10}},"oreB":{"name":"Dutalrous","icon":14,"color":"Green","raw":{"1":12,"2":11,"3":10}},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Siege Bow","C":"Strong Patron Siege Bow [Type C]","D":"Patron Siege Bow [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"w-wing-70","cat":"weapon","base":"Wing","level":70,"race":"all","name":"Patron Wing","icon":270,"iconCat":"weapon","oreA":{"name":"Setalian","icon":19,"color":"Green","raw":{"1":12,"2":11,"3":10}},"oreB":{"name":"Dutalrous","icon":14,"color":"Green","raw":{"1":12,"2":11,"3":10}},"mat":{"flawless":250,"mec":35,"ore":250,"fee":3500000000},"chances":{"ore":{"fail":85.0,"B":10.0,"C":4.8,"D":0.2},"recipe":{"B":20.0,"C":10.0,"D":3.0}},"results":{"B":"Intense Patron Wing","C":"Strong Patron Wing [Type C]","D":"Patron Wing [Rare D]"},"recipeIcons":{"B":335,"C":336,"D":337}},{"id":"s-acc-65","cat":"shield","base":"Sirius Protector","level":65,"race":"acc","name":"Sirius Protector","icon":47,"iconCat":"shield","oreA":{"name":"Teitalrous","icon":13,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"oreB":{"name":"Tutalian","icon":18,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"mat":{"flawless":75,"mec":7,"ore":150,"fee":1300000000},"chances":{"ore":{"B":20,"D":1,"fail":79},"recipe":{"B":40,"D":8}},"results":{"B":"Sirius Protector [Rare B]","D":"Sirius Protector [Rare D]"},"recipeIcons":{"B":492,"D":493}},{"id":"s-acc-67","cat":"shield","base":"Advanced Sirius Protector","level":67,"race":"acc","name":"Advanced Sirius Protector","icon":47,"iconCat":"shield","oreA":{"name":"Teitalrous","icon":13,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"oreB":{"name":"Tutalian","icon":18,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"mat":{"flawless":100,"mec":11,"ore":200,"fee":1500000000},"chances":{"ore":{"B":14,"C":5.5,"D":0.5,"fail":80},"recipe":{"B":30,"C":15,"D":5}},"results":{"B":"Intense Advanced Sirius Protector","C":"Solid Advanced Sirius Protector [Type C]","D":"Advanced Procyon Shield [Rare D]"},"recipeIcons":{"B":495,"C":496,"D":497}},{"id":"s-acc-70","cat":"shield","base":"Patron Sirius Protector","level":70,"race":"acc","name":"Patron Sirius Protector","icon":47,"iconCat":"shield","oreA":{"name":"Teitalrous","icon":13,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"oreB":{"name":"Tutalian","icon":18,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"mat":{"flawless":125,"mec":18,"ore":250,"fee":1800000000},"chances":{"ore":{"B":10,"C":4.8,"D":0.2,"fail":85},"recipe":{"B":20,"C":10,"D":3}},"results":{"B":"Intense Patron Sirius Protector","C":"Solid Patron Sirius Protector [Type C]","D":"Patron Procyon Shield [Rare D]"},"recipeIcons":{"B":499,"C":500,"D":501}},{"id":"s-belcor-65","cat":"shield","base":"Prokion Shield","level":65,"race":"belcor","name":"Prokion Shield","icon":48,"iconCat":"shield","oreA":{"name":"Teitalrous","icon":13,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"oreB":{"name":"Tutalian","icon":18,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"mat":{"flawless":75,"mec":7,"ore":150,"fee":1300000000},"chances":{"ore":{"B":20,"D":1,"fail":79},"recipe":{"B":40,"D":8}},"results":{"B":"Prokion Shield [Rare B]","D":"Procyon Shield [Rare D]"},"recipeIcons":{"B":503,"D":504}},{"id":"s-belcor-67","cat":"shield","base":"Advanced Procyon Shield","level":67,"race":"belcor","name":"Advanced Procyon Shield","icon":48,"iconCat":"shield","oreA":{"name":"Teitalrous","icon":13,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"oreB":{"name":"Tutalian","icon":18,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"mat":{"flawless":100,"mec":11,"ore":200,"fee":1500000000},"chances":{"ore":{"B":14,"C":5.5,"D":0.5,"fail":80},"recipe":{"B":30,"C":15,"D":5}},"results":{"B":"Intense Advanced Procyon Shield","C":"Solid Advanced Sirus Protector [Type C]","D":"Advanced Procyon Shield [Rare D]"},"recipeIcons":{"B":506,"C":507,"D":508}},{"id":"s-belcor-70","cat":"shield","base":"Patron Procyon Shield","level":70,"race":"belcor","name":"Patron Procyon Shield","icon":48,"iconCat":"shield","oreA":{"name":"Teitalrous","icon":13,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"oreB":{"name":"Tutalian","icon":18,"color":"Yellow","raw":{"1":9,"2":8,"3":7}},"mat":{"flawless":125,"mec":18,"ore":250,"fee":1800000000},"chances":{"ore":{"B":10,"C":4.8,"D":0.2,"fail":85},"recipe":{"B":20,"C":10,"D":3}},"results":{"B":"Intense Patron Procyon Shield","C":"Solid Patron Sirus Protector [Type C]","D":"Patron Procyon Shield [Rare D]"},"recipeIcons":{"B":510,"C":511,"D":512}}];

  var root = document.getElementById("nvm-combine");
  if (!root) return;
  var grid = root.querySelector("#nvm-combine-grid");
  var meta = root.querySelector("#nvm-combine-meta");
  var empty = root.querySelector("#nvm-combine-empty");
  var search = root.querySelector("#nvm-combine-search");
  var levelSel = root.querySelector("#nvm-combine-level");
  var raceSel = root.querySelector("#nvm-combine-race");
  var pills = root.querySelectorAll("[data-nvm-combine-cat]");
  var modal = root.querySelector("#nvm-combine-modal");
  var modalBody = root.querySelector("#nvm-combine-modal-body");
  var modalClose = root.querySelector("#nvm-combine-modal-close");

  var state = { cat: "all", q: "", level: "all", race: "all" };

  var RACE_LABEL = { all: "All Race", acc: "Accretia", belcor: "Bellato / Cora" };
  var CAT_LABEL = { weapon: "Weapon", shield: "Shield" };

  function raceMatches(c, race) {
    if (race === "all") return true;
    if (c.race === "all") return true;
    if (race === "belcor") return c.race === "belcor";
    return c.race === race;
  }
  function visible(c) {
    if (state.cat !== "all" && c.cat !== state.cat) return false;
    if (state.level !== "all" && String(c.level) !== state.level) return false;
    if (!raceMatches(c, state.race)) return false;
    if (state.q) {
      var hay = (c.name + " " + c.base + " " + c.cat + " level " + c.level + " " + RACE_LABEL[c.race]).toLowerCase();
      if (hay.indexOf(state.q) === -1) return false;
    }
    return true;
  }

  function cardHtml(c) {
    return '<article class="nvm-combine__card" data-id="' + c.id + '" tabindex="0" role="button" aria-label="' + c.name + ' combination">'
      + '<span class="nvm-combine__badge">' + CAT_LABEL[c.cat] + '</span>'
      + '<img class="nvm-combine__card-img" src="' + iconUrl(c.iconCat, c.icon) + '" alt="' + c.name + '" loading="lazy" width="66" height="66">'
      + '<span class="nvm-combine__card-name">' + c.name + '</span>'
      + '<span class="nvm-combine__card-tags"><span class="nvm-combine__lv">Lv. ' + c.level + '</span><span class="nvm-combine__race">' + RACE_LABEL[c.race] + '</span></span>'
      + '</article>';
  }

  function render() {
    var list = COMBOS.filter(visible);
    grid.innerHTML = list.map(cardHtml).join("");
    meta.textContent = list.length + (list.length === 1 ? " combination" : " combinations") + " found — click an item to view details";
    empty.hidden = list.length > 0;
  }

  /* ---------- modal ---------- */
  var GRADE_CLASS = { B: "nvm-combine__grade-b", C: "nvm-combine__grade-c", D: "nvm-combine__grade-d" };

  function slotHtml(img, qty, name, src) {
    return '<div class="nvm-combine__slot"><img src="' + img + '" alt="" width="42" height="42" loading="lazy">'
      + '<span class="nvm-combine__slot-qty">×' + qty + '</span>'
      + '<span class="nvm-combine__slot-name">' + name + '</span>'
      + (src ? '<span class="nvm-combine__slot-src">' + src + '</span>' : "") + '</div>';
  }
  function oreSourceHtml(ore) {
    var c = ore.color;
    var r = ore.raw;
    return ore.name + ' — obtained from Processing ' + c + ' Ore +1 / +2 / +3'
      + ' <span class="nvm-combine__mini-ores">'
      + '<img src="' + iconUrl("ore", r["1"]) + '" alt="' + c + ' Ore +1" title="' + c + ' Ore +1" width="24" height="24" loading="lazy">'
      + '<img src="' + iconUrl("ore", r["2"]) + '" alt="' + c + ' Ore +2" title="' + c + ' Ore +2" width="24" height="24" loading="lazy">'
      + '<img src="' + iconUrl("ore", r["3"]) + '" alt="' + c + ' Ore +3" title="' + c + ' Ore +3" width="24" height="24" loading="lazy">'
      + '</span>';
  }

  function detailHtml(c, mode) {
    /* mode: "ore" | "B" | "C" | "D" */
    var isRecipe = mode !== "ore";
    var grade = isRecipe ? mode : null;
    var m = c.mat;
    var slots = [];
    slots.push(slotHtml(iconUrl(c.iconCat, c.icon), 1, c.name, c.cat === "weapon"
      ? "Obtained from Random Normal Weapon Box Level 65-70"
      : "Obtained from its normal Shield source"));
    slots.push(slotHtml(iconUrl("resource", FLAWLESS_ICON), m.flawless, "Flawless Metallic Crystal", "Obtained from Monster Drop"));
    slots.push(slotHtml(iconUrl("resource", MEC_ICON), m.mec, "Mega Energy Core", "Obtained from Cash Shop"));
    slots.push(slotHtml(iconUrl("resource", c.oreA.icon), m.ore, c.oreA.name, oreSourceHtml(c.oreA)));
    if (isRecipe) {
      var rn = "Lv. " + c.level + " Type " + grade + " " + (c.cat === "weapon" ? "Weapon" : "Shield") + " Recipe";
      slots.push(slotHtml(iconUrl("resource", c.recipeIcons[grade]), 1, rn, "Obtained from Gacha Box"));
    } else {
      slots.push(slotHtml(iconUrl("resource", c.oreB.icon), m.ore, c.oreB.name, oreSourceHtml(c.oreB)));
    }

    /* Chance line: only the outcomes of the ACTIVE route.
       Recipe D yields fail + D only (never B/C) — fail = 100 - success.
       Each outcome is colored: Fail red, B yellow, C orange, D blue. */
    var ch = isRecipe ? c.chances.recipe : c.chances.ore;
    var chanceLine = "";
    if (isRecipe) {
      chanceLine = '<span class="nvm-combine__chance-fail">Fail: ' + pct(100 - ch[grade]) + '%</span> &nbsp;•&nbsp; <span class="nvm-combine__chance-' + grade.toLowerCase() + '">Grade ' + grade + ': ' + pct(ch[grade]) + '%</span>';
    } else {
      var parts = ['<span class="nvm-combine__chance-fail">Fail: ' + pct(ch.fail) + '%</span>'];
      if (ch.B !== undefined) parts.push('<span class="nvm-combine__chance-b">Grade B: ' + pct(ch.B) + '%</span>');
      if (ch.C !== undefined) parts.push('<span class="nvm-combine__chance-c">Grade C: ' + pct(ch.C) + '%</span>');
      if (ch.D !== undefined) parts.push('<span class="nvm-combine__chance-d">Grade D: ' + pct(ch.D) + '%</span>');
      chanceLine = parts.join(" &nbsp;•&nbsp; ");
    }

    /* Result list: one row per Excel outcome, each with its own icon,
       % chance, result name and +/slot note. Fail returns the Normal item
       (same + and slots); success is the grade result at +0, 7 Slots. */
    function resultRow(pctVal, gradeLabel, gradeClass, name, note) {
      return '<div class="nvm-combine__result ' + gradeClass + '"><img src="' + iconUrl(c.iconCat, c.icon) + '" alt="" width="42" height="42" loading="lazy"><div class="nvm-combine__result-body">'
        + '<span class="nvm-combine__result-line"><span class="nvm-combine__result-pct">' + pct(pctVal) + '%</span><span class="nvm-combine__result-grade">' + gradeLabel + '</span></span>'
        + '<span class="nvm-combine__result-name">' + name + '</span>'
        + '<span class="nvm-combine__result-note">' + note + '</span></div></div>';
    }
    var results = [];
    if (isRecipe) {
      results.push(resultRow(100 - ch[grade], "Fail", "nvm-combine__result--fail", c.name, "Normal — same + and slots"));
      results.push(resultRow(ch[grade], "Grade " + grade, GRADE_CLASS[grade], c.results[grade], "+0, 7 Slots"));
    } else {
      results.push(resultRow(ch.fail, "Fail", "nvm-combine__result--fail", c.name, "Normal — same + and slots"));
      Object.keys(c.results).forEach(function (g) {
        results.push(resultRow(ch[g], "Grade " + g, GRADE_CLASS[g], c.results[g], "+0, 7 Slots"));
      });
    }

    var tabs = ['<button type="button" class="nvm-combine__tab' + (mode === "ore" ? " is-active" : "") + '" data-mode="ore">With Ore</button>'];
    ["B", "C", "D"].forEach(function (g) {
      if (c.results[g]) {
        tabs.push('<button type="button" class="nvm-combine__tab' + (mode === g ? " is-active" : "") + '" data-mode="' + g + '">Recipe ' + g + '</button>');
      }
    });

    return '<div class="nvm-combine__modal-head">'
      + '<img src="' + iconUrl(c.iconCat, c.icon) + '" alt="' + c.name + '" width="64" height="64">'
      + '<div><h3>' + c.name + '</h3><p>' + CAT_LABEL[c.cat] + ' Combination — Level ' + c.level + '</p>'
      + '<p class="nvm-combine__modal-race">' + RACE_LABEL[c.race] + '</p></div></div>'
      + '<div class="nvm-combine__tabs" role="tablist">' + tabs.join("") + '</div>'
      + '<div class="nvm-combine__modal-cols"><div class="nvm-combine__mats"><h4>Material Needed</h4><div class="nvm-combine__slots">' + slots.join("") + '</div></div>'
      + '<div class="nvm-combine__side"><h4>Combination Fee</h4><p class="nvm-combine__fee">' + money(m.fee) + ' Money</p>'
      + '<h4>Combination Chance</h4><p class="nvm-combine__chance">' + chanceLine + '</p>'
      + '<h4>Combination Result</h4><div class="nvm-combine__results">' + results.join("") + '</div>'
      + '</div></div>';
  }

  var current = null, currentMode = "ore";
  function openModal(id) {
    var c = null;
    for (var i = 0; i < COMBOS.length; i++) if (COMBOS[i].id === id) { c = COMBOS[i]; break; }
    if (!c) return;
    current = c; currentMode = "ore";
    /* Move the dialog to <body>: inside the article, an ancestor transform
       makes position:fixed relative to that ancestor, so the dialog lands
       offset / cut off instead of centered on the viewport. */
    if (modal.parentNode !== document.body) document.body.appendChild(modal);
    modalBody.innerHTML = detailHtml(c, "ore");
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    current = null;
  }

  grid.addEventListener("click", function (e) {
    var card = e.target.closest(".nvm-combine__card");
    if (card) openModal(card.getAttribute("data-id"));
  });
  grid.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      var card = e.target.closest(".nvm-combine__card");
      if (card) { e.preventDefault(); openModal(card.getAttribute("data-id")); }
    }
  });
  modalBody.addEventListener("click", function (e) {
    var tab = e.target.closest(".nvm-combine__tab");
    if (tab && current) {
      currentMode = tab.getAttribute("data-mode");
      modalBody.innerHTML = detailHtml(current, currentMode);
    }
  });
  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  pills.forEach(function (p) {
    p.addEventListener("click", function () {
      pills.forEach(function (x) { x.classList.remove("is-active"); });
      p.classList.add("is-active");
      state.cat = p.getAttribute("data-nvm-combine-cat");
      render();
    });
  });
  search.addEventListener("input", function () { state.q = search.value.trim().toLowerCase(); render(); });
  levelSel.addEventListener("change", function () { state.level = levelSel.value; render(); });
  raceSel.addEventListener("change", function () { state.race = raceSel.value; render(); });

  render();
})();
