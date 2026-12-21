import { useState, useEffect, useRef } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// ── DATA ──────────────────────────────────────────────────────────

// The Supply Log is hidden. Change false to true to bring it (and its admin) back.
const SHOW_SUPPLY_LOG = false;

const SETUPS = ["Dr. Arash", "Dr. Roberts", "Dr. Maya", "Dr. Strobel", "Grand Smiles Chicago", "Esha/CDC", "Milwaukee Setup"];

// Admin lists also show any older setup names that still have saved entries (e.g. Grand Smiles Rockford)
const withHistoryOf = (list, subs) => [...list, ...[...new Set(subs.map(s => s.setup))].filter(s => s && !list.includes(s))];
const withHistory = (subs) => withHistoryOf(SETUPS, subs);

const TANK_LOCATIONS = ["Esha", "CDC 26th", "CDC IP", "Grand Smiles Chicago", "Southwest Pediatric"];

// ── SETUP INVENTORY CHECK DATA ────────────────────────────────────

const SETUP_TYPE = {
  "Dr. Arash": "toughbuilt", "Dr. Roberts": "drawers", "Dr. Maya": "toughbuilt", "Dr. Strobel": "toughbuilt",
  "Grand Smiles Chicago": "drawers", "Esha/CDC": "toughbuilt", "Milwaukee Setup": "toughbuilt",
};
const SETUP_TYPE_LABEL = { toughbuilt: "Toughbuilts", drawers: "Drawers setup" };

const IV_BLUE = "#1d4ed8", IV_RED = "#ec4899", IV_YELLOW = "#eab308";

const cnt  = (id, label, par, extra = {}) => ({ k: "count", id, label, par, ...extra });
const lowI = (id, label, hint, extra = {}) => ({ k: "low", id, label, hint, unit: "box", start: 1, ...extra });
const szI  = (id, label, hint, sizes, amounts) => ({ k: "sizes", id, label, hint, sizes, amounts });
const head = (label) => ({ k: "head", label });

const INV = {
  opaW: cnt("opaW", "OPA – White", 7), opaB: cnt("opaB", "OPA – Black", 7), opaG: cnt("opaG", "OPA – Green", 5),
  opaY: cnt("opaY", "OPA – Yellow", 3), opaR: cnt("opaR", "OPA – Red", 3),
  oralTubes: szI("oralTubes", "Oral Tubes", "should have 2 of each", ["3.0", "4.0", "5.0", "6.0", "7.0"]),
  igel: szI("igel", "I-Gels", "should have 1 of each", ["1.5", "2", "2.5", "3", "4", "5"]),
  blades: szI("blades", "McGrath Blades", "should have 1 of each", ["Spare Mac 2", "Mac 3", "Mac 4"]),
  suction: szI("suction", "Soft Suction Catheters", "", ["10Fr", "12Fr", "14Fr"], { "10Fr": 10, "12Fr": 10, "14Fr": 5 }),
  hepa: cnt("hepa", "HEPA Filters", 25),
  npa: szI("npa", "NPAs", "", ["18", "20", "22", "24", "26", "28", "30", "32", "34"],
    { "18": 5, "20": 5, "22": 5, "24": 5, "26": 2, "28": 2, "30": 2, "32": 2, "34": 2 }),
  tube40c: cnt("tube40c", "4.0 Cuffed Tubes", 15), tube45c: cnt("tube45c", "4.5 Cuffed Tubes", 15),
  tube50c: cnt("tube50c", "5.0 Cuffed Tubes", 5), tube55c: cnt("tube55c", "5.5 Cuffed Tubes", 3),
  tube40u: lowI("tube40u", "4.0 Uncuffed Tubes", "Low if 3 or fewer", { unit: "tube" }), tube45u: lowI("tube45u", "4.5 Uncuffed Tubes", "Low if 3 or fewer", { unit: "tube" }),
  tubeExt: cnt("tubeExt", "Tube Extensions", 30), redRubber: cnt("redRubber", "Red Rubbers", 30),
  lube: cnt("lube", "Lube", 3, { stepper: true }), afrin: cnt("afrin", "Afrin", 2, { stepper: true }),
  adultTubes: szI("adultTubes", "Adult Tubes", "should have 2 of each", ["6.0", "6.5", "7.0", "7.5"]),
  pedsCircuit: cnt("pedsCircuit", "Peds Circuits", 5), adultCircuit: cnt("adultCircuit", "Adult Circuits", 2),
  ekg: cnt("ekg", "EKG Stickers", 3), sampling: cnt("sampling", "Sampling Lines", 2),
  waterTrap: cnt("waterTrap", "Water Trap", 1), dippinDots: cnt("dippinDots", "Dippin' Dots Bags", 1),
  propofol: cnt("propofol", "Propofol", 25), sevo: cnt("sevo", "Sevo", 4),
  dex: cnt("dex", "Dexamethasone", 3), lido: cnt("lido", "Lidocaine", 2),
  glyco: lowI("glyco", "Glyco", "Low if 15 vials or fewer"), zofran: lowI("zofran", "Zofran", "Low if 15 vials or fewer"), toradol: lowI("toradol", "Toradol", "Low if 15 vials or fewer"),
  emergency: { k: "group", id: "emergency", label: "Emergency Meds", hint: "Check that these are all there", items: [
    { id: "albuterol", label: "Albuterol", hint: "should have 2" },
    { id: "epi1", label: "Epi (1mg/mL)", hint: "should have 3 vials" },
    { id: "epi01", label: "Epi (0.1mg/mL)", hint: "should have 1 vial" },
    { id: "atropine", label: "Atropine", hint: "should have 2 vials" },
    { id: "succ", label: "Succinylcholine", hint: "should have 2 vials" },
  ] },
  iv22: cnt("iv22", "22g IV Catheters", 30, { color: IV_BLUE }),
  iv20: lowI("iv20", "20g IV Catheters", "Low if 5 or fewer", { color: IV_RED, unit: "catheter" }),
  iv24: lowI("iv24", "24g IV Catheters", "Low if 5 or fewer", { color: IV_YELLOW, unit: "catheter" }),
  hubs: cnt("hubs", "Hubs", 30),
  alcohol: lowI("alcohol", "Alcohol Wipes", "Low if 50 or fewer", { max: 5 }),
  tegaderm: lowI("tegaderm", "Tegaderm", "Low if 50 or fewer"),
  tourniquets: lowI("tourniquets", "Tourniquets", "Low if 10 or fewer", { unit: "", start: 10 }),
  gauze: lowI("gauze", "4x4 Gauze", "Low if 1 full pack or less", { unit: "pack" }),
  needles18: lowI("needles18", "18g Needles", "Low if 1.5 boxes or less"),
  clearTape: cnt("clearTape", "Clear Tape", 5), thickSilk: cnt("thickSilk", "Thick Silk Tape", 3), thinSilk: cnt("thinSilk", "Thin Silk Tape", 3),
  syr1: cnt("syr1", "1cc Syringes", 20), syr5: cnt("syr5", "5cc Syringes", 50), syr20: cnt("syr20", "20cc Syringes", 30), syr50: cnt("syr50", "50cc Syringes", 2),
  lrTubing: cnt("lrTubing", "LR Tubing", 25), lr250: cnt("lr250", "LR 250cc Bags", 30), lr500: cnt("lr500", "LR 500mL Bags", 2),
  smallMask: cnt("smallMask", "Small Peds Masks", 15), largeMask: cnt("largeMask", "Large Peds Masks", 25), duoNeb: cnt("duoNeb", "Duo Neb Kits", 4),
  adultMaskM: cnt("adultMaskM", "Adult Mask – Medium", 3), adultMaskL: cnt("adultMaskL", "Adult Mask – Large", 3),
};

const X = INV;
const TUBES = [X.tube40c, X.tube45c, X.tube50c, X.tube55c, X.tube40u, X.tube45u, X.tubeExt, X.redRubber, X.lube, X.afrin];
const OPAS = [X.opaW, X.opaB, X.opaG, X.opaY, X.opaR];
const IV_CORE = [X.iv22, X.iv20, X.iv24, X.hubs, X.alcohol, X.tegaderm];
const SYRINGES = [head("Syringes"), X.syr1, X.syr5, X.syr20, X.syr50];
const SYRINGES_LR = [...SYRINGES, head("Lactated Ringer's"), X.lrTubing, X.lr250, X.lr500];
const SYRINGES_LR_TB = [...SYRINGES, head("Lactated Ringer's"), X.lrTubing, X.lr250]; // Toughbuilt: 500mL is in the Adult Bag

const TANK_ITEMS = [
  { k: "need", id: "oxygen", label: "Oxygen", hint: "empties" },
  { k: "need", id: "nitrous", label: "Nitrous", hint: "empties" },
  { k: "need", id: "o2dtank", label: "O2 D-tank (PACU)", hint: "empties" },
];

const INV_LAYOUTS = {
  tanks: [{ title: "Tanks", items: TANK_ITEMS }],
  drawers: [
    { title: "Airway Drawer – Top", items: [...OPAS, X.npa, X.suction, X.oralTubes, X.igel, X.blades, head("Tubes"), ...TUBES, X.adultTubes] },
    { title: "Airway Drawer – Bottom", items: [X.pedsCircuit, X.adultCircuit, X.ekg, X.sampling, X.waterTrap, X.dippinDots] },
    { title: "Medication Drawer", items: [head("Routine Meds"), X.propofol, X.sevo, X.dex, X.lido, X.glyco, X.zofran, X.toradol, head("Emergency Meds"), X.emergency] },
    { title: "IV Drawer", items: [...IV_CORE, X.tourniquets, X.gauze, X.needles18, X.clearTape, X.thickSilk, X.thinSilk, ...SYRINGES_LR] },
    { title: "Bottom Drawer", items: [X.smallMask, X.largeMask, X.duoNeb, X.hepa] },
  ],
  toughbuilt: [
    { title: "Routine Meds Drawer", items: [X.propofol, X.sevo, X.dex, X.lido, X.glyco, X.zofran, X.toradol, X.needles18, X.clearTape, X.thickSilk, X.thinSilk] },
    { title: "IV Drawer", items: [...IV_CORE, X.gauze, X.tourniquets, ...SYRINGES_LR_TB] },
    { title: "Machine Bag / Monitor Box", items: [X.ekg, X.sampling, X.waterTrap] },
    { title: "Airway Bag", items: [...TUBES.filter(t => t !== X.tube55c), X.pedsCircuit, X.smallMask, X.largeMask, X.hepa, X.blades] },
    { title: "Emergency Bag", items: [X.emergency, head("Airway Equipment"), ...OPAS, X.npa, X.oralTubes, X.igel, X.duoNeb, X.suction] },
    { title: "Adult Bag", items: [X.adultTubes, X.tube55c, X.dippinDots, X.lr500, X.adultCircuit, head("Adult Masks"), X.adultMaskM, X.adultMaskL] },
  ],
};

const unitText = (q, unit) => !unit ? `${q}` : `${q} ${q === 1 ? unit : (unit === "box" ? "boxes" : unit + "s")}`;

function invItemDone(item, a) {
  if (item.k === "head") return true;
  if (item.k === "count" || item.k === "need") return a !== undefined && a !== "";
  if (item.k === "low") return !!a?.status;
  if (a?.status === "yes") return true;
  if (a?.status === "no") return Object.values(a.qtys || {}).some(q => q > 0);
  return false;
}

function computeNeeded(type, ans) {
  const out = [];
  (INV_LAYOUTS[type] || []).forEach(sec => sec.items.forEach(it => {
    const a = ans[it.id];
    if (it.k === "count") {
      const n = it.par - Number(a);
      if (a !== undefined && a !== "" && n > 0) out.push({ section: sec.title, label: it.label, qty: String(n), color: it.color });
    } else if (it.k === "need") {
      if (Number(a) > 0) out.push({ section: sec.title, label: it.label, qty: String(Number(a)) });
    } else if (it.k === "low") {
      if (a?.status === "low") out.push({ section: sec.title, label: it.label, qty: unitText(a.qty, it.unit), color: it.color });
    } else if (it.k === "sizes" && a?.status === "no") {
      it.sizes.forEach(s => { const q = a.qtys?.[s] || 0; if (q > 0) out.push({ section: sec.title, label: `${it.label} ${s}`, qty: String(q) }); });
    } else if (it.k === "group" && a?.status === "no") {
      it.items.forEach(m => { const q = a.qtys?.[m.id] || 0; if (q > 0) out.push({ section: sec.title, label: m.label, qty: String(q) }); });
    }
  }));
  return out;
}

// Every answer, for the "show all entries" view and the CSV
function rawRows(type, ans) {
  const out = [];
  (INV_LAYOUTS[type] || []).forEach(sec => sec.items.forEach(it => {
    if (it.k === "head") return;
    const a = ans?.[it.id];
    let value = "—", need = "";
    if (it.k === "need") {
      value = a === undefined || a === "" ? "—" : `${a} ${it.hint || ""}`.trim();
      need = Number(a) > 0 ? String(Number(a)) : "";
    } else if (it.k === "count") {
      value = a === undefined || a === "" ? "—" : `${a} (par ${it.par})`;
      const n = it.par - Number(a);
      need = a !== undefined && a !== "" && n > 0 ? String(n) : "";
    } else if (it.k === "low") {
      value = a?.status === "low" ? "Low" : a?.status === "ok" ? "OK" : "—";
      need = a?.status === "low" ? unitText(a.qty, it.unit) : "";
    } else {
      const keys = it.k === "sizes" ? it.sizes.map(s => [s, s]) : it.items.map(m => [m.id, m.label]);
      if (a?.status === "yes") value = "All there";
      else if (a?.status === "no") {
        value = "Missing";
        need = keys.filter(([k]) => a.qtys?.[k] > 0).map(([k, l]) => `${l} ×${a.qtys[k]}`).join(", ");
      }
    }
    out.push({ section: sec.title, label: it.label, value, need });
  }));
  return out;
}

const AUTO_ITEMS = [
  { id: "pedsCircuit",   label: "Peds Circuit",    tag: "1",   calc: () => 1 },
  { id: "circuitFilter", label: "Circuit Filter",  tag: "n−1", calc: n => Math.max(0, n - 1) },
  { id: "redRubber",     label: "12 Fr Red Rubber", tag: "n",  calc: n => n },
  { id: "tubeExt",       label: "Tube Extension",  tag: "n",   calc: n => n },
  { id: "iv22g",         label: "22g IV",           tag: "n",  calc: n => n },
  { id: "ivTubing",      label: "IV Tubing",        tag: "n",  calc: n => n },
  { id: "ivHub",         label: "IV Hub",           tag: "n",  calc: n => n },
  { id: "ivFluids",      label: "IV Fluids",        tag: "n",  calc: n => n },
  { id: "propofol",      label: "Propofol",         tag: "n",  calc: n => n },
  { id: "syr20",         label: "20cc Syringes",    tag: "n",  calc: n => n },
  { id: "syr5",          label: "5cc Syringes",     tag: "autofill = tubes + routine meds", calc: n => n + 4 },
];

const MANUAL_ITEMS = [
  { id: "smallPedsMask", label: "Small Peds Mask" },
  { id: "largePedsMask", label: "Large Peds Mask" },
  { id: "tube40",        label: "4.0 Cuffed Tube" },
  { id: "tube45",        label: "4.5 Cuffed Tube" },
  { id: "tube50",        label: "5.0 Cuffed Tube" },
  { id: "tube55",        label: "5.5 Cuffed Tube" },
];

const RARE_ITEMS = [
  { id: "oralTubes",       label: "Oral Tubes",                    sizes: ["3.0","4.0","5.0","6.0","7.0"] },
  { id: "igel",            label: "I-Gel",                         sizes: ["1.5","2","2.5","3","4","5"] },
  { id: "opa",             label: "OPA",                           sizes: ["Black","White","Green","Yellow","Red"] },
  { id: "npa",             label: "NPA",                           sizes: ["18","20","22","24","26","28","30","32","34"] },
  { id: "softSuction",     label: "Soft Suction",                  sizes: ["10Fr","14Fr"] },
  { id: "duoNebMask",      label: "Duo Neb Mask",                  sizes: null },
  { id: "duoNebVial",      label: "Duo Neb Vial",                  sizes: null },
  { id: "adultCircuit",    label: "Adult Circuit",                 sizes: null },
  { id: "adultMask",       label: "Adult Mask",                    sizes: ["Medium","Large"] },
  { id: "adultTubes",      label: "Adult Tubes",                   sizes: ["6.0","6.5","7.0","7.5"] },
  { id: "co2Bag",          label: "CO2 Absorber (Dippin' Dots)",   sizes: null },
  { id: "samplingLine",    label: "Sampling Line",                 sizes: null },
  { id: "waterTrap",       label: "Water Trap",                    sizes: null },
  { id: "iv20g",           label: "20g IV",                        sizes: null },
  { id: "iv24g",           label: "24g IV",                        sizes: null },
  { id: "epi1",            label: "Epi (1mg/mL)",                  sizes: null },
  { id: "epi01",           label: "Epi (0.1mg/mL)",               sizes: null },
  { id: "atropine",        label: "Atropine",                      sizes: null },
  { id: "albuterol",       label: "Albuterol Inhaler (empty)",     sizes: null },
  { id: "succinylcholine", label: "Succinylcholine (vial empty)",  sizes: null },
];

const EMERGENCY_MEDS = [
  { id: "sodiumBicarb",    label: "Sodium Bicarbonate" },
  { id: "nitro",           label: "Nitroglycerin 0.4mg/tablet" },
  { id: "flumazenil",      label: "Flumazenil .1mg/mL" },
  { id: "furosemide",      label: "Furosemide 10mg/mL" },
  { id: "esmolol",         label: "Esmolol 10mg/mL" },
  { id: "d50",             label: "D50" },
  { id: "metoprolol",      label: "Metoprolol" },
  { id: "labetalol",       label: "Labetalol HCl 5mg/mL" },
  { id: "tranexamic",      label: "Tranexamic Acid 100mg/mL" },
  { id: "neostigmine",     label: "Neostigmine 1mg/mL" },
  { id: "cefazolin",       label: "Cefazolin" },
  { id: "ampicillin",      label: "Ampicillin 1g/vial" },
  { id: "hydrocortisone",  label: "Hydrocortisone 100mg" },
  { id: "magnesium",       label: "Magnesium 500mg/mL" },
  { id: "calciumGluc",     label: "Calcium Gluconate 100mg/mL" },
  { id: "hydralazine",     label: "Hydralazine 20mg/mL" },
  { id: "phenylephrine",   label: "Phenylephrine 10mg/mL" },
  { id: "ephedrine",       label: "Ephedrine 5mL/mL" },
  { id: "amiodarone",      label: "Amiodarone 50mg/mL" },
  { id: "adenosine",       label: "Adenosine 3mg/mL" },
  { id: "diphenhydramine", label: "Diphenhydramine 50mg/mL" },
  { id: "naloxone",        label: "Naloxone HCl 0.4mg/mL" },
  { id: "rocuronium",      label: "Rocuronium 10mg/mL" },
  { id: "ryanodex",        label: "Ryanodex" },
  { id: "dantrolene",      label: "Dantrolene" },
  { id: "sterileWater",    label: "Sterile Water 50cc" },
];

const LOW_ITEMS = [
  { id: "ekgStickers",  label: "EKG Stickers",   hint: "<2 full packs", restock: "2 packs" },
  { id: "syr1cc",       label: "1cc Syringes",    hint: "<10",           restock: "25" },
  { id: "glyco",        label: "Glyco",           hint: "<15",           restock: "1 box" },
  { id: "zofran",       label: "Zofran",          hint: "<15",           restock: "1 box" },
  { id: "toradol",      label: "Toradol",         hint: "<10",           restock: "1 box" },
  { id: "dex",          label: "Dexamethasone",   hint: "<3",            restock: "2 bottles" },
  { id: "lido",         label: "Lidocaine",       hint: "<2",            restock: "1 bottle" },
  { id: "sevo",         label: "Sevo",            hint: "<4",            restock: "2 bottles" },
  { id: "tourniquets",  label: "Tourniquets",     hint: "",              restock: "1 roll" },
  { id: "alcoholWipes", label: "Alcohol Wipes",   hint: "<50ish",        restock: "1 box" },
  { id: "tegaderm",     label: "Tegaderm",        hint: "<30",           restock: "1 box" },
  { id: "gauze4x4",     label: "4x4 Gauze",       hint: "<1 full pack",  restock: "1 pack" },
  { id: "needles18g",   label: "18g Needles",     hint: "<50",           restock: "1 box" },
  { id: "afrin",        label: "Afrin",           hint: "<2",            restock: "1 bottle" },
  { id: "lube",         label: "Lube",            hint: "<3",            restock: "1 bottle" },
  { id: "clearTape",    label: "Clear Tape",      hint: "<3",            restock: "3 rolls" },
  { id: "thickSilk",    label: "Thick Silk Tape", hint: "<2",            restock: "2 rolls" },
  { id: "thinSilk",     label: "Thin Silk Tape",  hint: "<2",            restock: "2 rolls" },
];

const DC_FIELDS = [
  { id: "morphine",  label: "Morphine" },
  { id: "versed",    label: "Versed" },
  { id: "ketamine",  label: "Ketamine" },
  { id: "fentanyl",  label: "Fentanyl" },
  { id: "dilaudid",  label: "Dilaudid" },
  { id: "oxygenPSI", label: "Oxygen PSI" },
];

// ── HELPERS ───────────────────────────────────────────────────────

function getMondayOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  d.setHours(0, 0, 0, 0);
  return d;
}

function getMonthStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function fmtDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

// ── DRAFTS (saved on this phone only, until submitted) ───────────
const DRAFT_MAX_AGE = 2 * 24 * 60 * 60 * 1000; // 2 days
function readDraft(key) {
  try {
    const d = JSON.parse(localStorage.getItem(key) || "null");
    if (!d || Date.now() - d.savedAt > DRAFT_MAX_AGE) { localStorage.removeItem(key); return null; }
    return d;
  } catch { return null; }
}
function writeDraft(key, data) { try { localStorage.setItem(key, JSON.stringify({ ...data, savedAt: Date.now() })); } catch {} }
function clearDraft(key) { try { localStorage.removeItem(key); } catch {} }
const DRAFT_INFO = {
  inv:  { key: "invDraft",  title: "Inventory check", accent: "#7c3aed", bg: "#faf5ff" },
  tank: { key: "tankDraft", title: "Tanks check",     accent: "#ea580c", bg: "#fff7ed" },
  dc:   { key: "dcDraft",   title: "Daily check",     accent: "#0891b2", bg: "#ecfeff" },
};
function draftWhere(kind, d) {
  if (kind === "tank") return d.step === 1 ? "entering tanks" : "just started";
  if (kind === "dc") {
    const filled = Object.values(d.values || {}).filter(v => v !== "").length + (d.aed ? 1 : 0);
    return `${filled} of ${DC_FIELDS.length + 1} answered`;
  }
  const n = (INV_LAYOUTS[SETUP_TYPE[d.setup]] || []).length;
  return d.step === -1 ? "writing a note" : d.step > n ? "on the review page" : d.step > 0 ? `page ${d.step} of ${n}` : "just started";
}

function initRare() {
  return Object.fromEntries(
    RARE_ITEMS.map(item => [
      item.id,
      { checked: false, qty: 0, sizeQtys: item.sizes ? Object.fromEntries(item.sizes.map(s => [s, 0])) : null }
    ])
  );
}

function initEmergencyMeds() {
  return Object.fromEntries(EMERGENCY_MEDS.map(m => [m.id, false]));
}

// ── STEPPER ───────────────────────────────────────────────────────

function Stepper({ value, onChange, max = Infinity, min = 0 }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <button onClick={() => onChange(Math.max(min, value - 1))} style={C.stepBtn}>−</button>
      <span style={C.stepVal}>{value}</span>
      <button onClick={() => onChange(Math.min(max, value + 1))} style={C.stepBtn}>+</button>
    </div>
  );
}

// ── INVENTORY CHECK ITEM ──────────────────────────────────────────

function ToggleButtons({ options, value, onChange }) {
  return (
    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
      {options.map(o => {
        const on = value === o.v;
        return (
          <button key={o.v} onClick={() => onChange(on ? null : o.v)}
            style={{ padding: "6px 14px", borderRadius: 8, border: "2px solid", fontWeight: 600, fontSize: 13, cursor: "pointer",
              borderColor: on ? o.color : "#e2e8f0", background: on ? o.bg : "#fff", color: on ? o.color : "#475569" }}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const OK_LOW  = [{ v: "ok", label: "OK", color: "#16a34a", bg: "#f0fdf4" }, { v: "low", label: "Low", color: "#dc2626", bg: "#fff5f5" }];
const YES_NO  = [{ v: "yes", label: "All there", color: "#16a34a", bg: "#f0fdf4" }, { v: "no", label: "Need more", color: "#dc2626", bg: "#fff5f5" }];

function InvItem({ item, a, set, missing }) {
  const flag = missing && !invItemDone(item, a);
  const rowStyle = { ...C.row, flexWrap: "wrap", gap: 8, ...(flag ? { background: "#fff5f5", margin: "0 -10px", padding: "9px 10px", borderRadius: 8 } : {}) };
  const labelEl = (
    <div style={{ flex: 1, minWidth: 140 }}>
      <span style={{ fontSize: 15, color: item.color || "#1e293b", fontWeight: item.color ? 700 : 400 }}>{item.label}</span>
      <span style={{ fontSize: 11, color: "#94a3b8", marginLeft: 6, whiteSpace: "nowrap", display: "inline-block" }}>
        {item.k === "count" ? `(Par = ${item.par})` : item.hint ? `(${item.hint})` : ""}
      </span>
    </div>
  );

  if (item.k === "head") return <div style={{ ...C.label, marginTop: 18, marginBottom: 2, color: "#94a3b8" }}>{item.label}</div>;

  if (item.k === "count" || item.k === "need") {
    const v = a ?? "";
    const input = (
      <input type="number" inputMode="numeric" pattern="[0-9]*" min="0" placeholder="—"
        value={v} onChange={e => set(e.target.value.replace(/[^0-9]/g, ""))}
        style={{ width: 52, padding: "7px 4px", borderRadius: 8, border: `1.5px solid ${flag ? "#dc2626" : "#e2e8f0"}`, fontSize: 16, fontWeight: 600, textAlign: "center", outline: "none" }} />
    );
    return (
      <div style={{ ...rowStyle, flexWrap: "nowrap" }}>
        <div style={{ flex: 1, minWidth: 0 }}>{labelEl}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
          <button onClick={() => set(String(Math.max(0, Number(v || 0) - 1)))} style={C.stepBtn}>−</button>
          {input}
          <button onClick={() => set(String(Number(v || 0) + 1))} style={C.stepBtn}>+</button>
        </div>
      </div>
    );
  }

  if (item.k === "low") {
    return (
      <div style={{ borderBottom: "1px solid #f1f5f9" }}>
        <div style={{ ...rowStyle, borderBottom: "none" }}>
          {labelEl}
          <ToggleButtons options={OK_LOW} value={a?.status}
            onChange={s => set(!s ? undefined : s === "low" ? { status: "low", qty: a?.qty || item.start } : { status: "ok" })} />
        </div>
        {a?.status === "low" && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 0 10px 12px" }}>
            <span style={{ fontSize: 13, color: "#475569" }}>Bring: <b>{unitText(a.qty, item.unit)}</b></span>
            <Stepper value={a.qty} min={1} max={item.max ?? Infinity} onChange={q => set({ status: "low", qty: q })} />
          </div>
        )}
      </div>
    );
  }

  // "sizes" and "group"
  const keys = item.k === "sizes"
    ? item.sizes.map(s => [s, `Size ${s}`, item.amounts ? `should have ${item.amounts[s]}` : null])
    : item.items.map(m => [m.id, m.label, m.hint]);
  return (
    <div style={{ borderBottom: "1px solid #f1f5f9" }}>
      <div style={{ ...rowStyle, borderBottom: "none" }}>
        {labelEl}
        <ToggleButtons options={YES_NO} value={a?.status}
          onChange={s => set(!s ? undefined : s === "no" ? { status: "no", qtys: a?.qtys || {} } : { status: "yes" })} />
      </div>
      {(item.k === "sizes" || a?.status !== "no") && (item.k === "sizes" ? (
        <div style={{ padding: "0 0 10px" }}>
          {(item.amounts
            ? [...new Set(item.sizes.map(sz => item.amounts[sz]))].map(n => [n, item.sizes.filter(sz => item.amounts[sz] === n)])
            : [[null, item.sizes]]
          ).map(([n, group]) => (
            <div key={n ?? "all"} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 4 }}>
              {n !== null && <span style={{ fontSize: 12, color: "#475569", fontWeight: 600, minWidth: 64 }}>{n} of each:</span>}
              {group.map(sz => (
                <span key={sz} style={{ fontSize: 12, fontWeight: 600, color: "#64748b", background: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: 6, padding: "2px 8px" }}>{sz}</span>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: "0 0 10px" }}>
          {item.items.map(m => (
            <div key={m.id} style={{ fontSize: 13, color: "#64748b", padding: "2px 0" }}>
              • {m.label}{m.hint && <span style={{ fontSize: 11, color: "#94a3b8", marginLeft: 6 }}>({m.hint})</span>}
            </div>
          ))}
        </div>
      ))}
      {a?.status === "no" && (
        <div style={{ padding: "0 0 10px 12px" }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: flag ? "#dc2626" : "#475569", marginBottom: 4 }}>Select how many needed</div>
          {keys.map(([k, l, h]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0" }}>
              <span style={{ fontSize: 13, color: "#475569" }}>{l}{h && <span style={{ fontSize: 11, color: "#94a3b8", marginLeft: 6 }}>({h})</span>}</span>
              <Stepper value={a.qtys?.[k] || 0} onChange={q => set({ status: "no", qtys: { ...a.qtys, [k]: q } })} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Needed list grouped by section; tap a row to cross it off (not saved)
function NeededList({ needed, crossed, onToggle }) {
  if (!needed.length) return <p style={{ fontSize: 14, color: "#16a34a", fontWeight: 600, margin: "4px 0" }}>Nothing needed ✓</p>;
  const sections = [...new Set(needed.map(n => n.section))];
  return sections.map(sec => (
    <div key={sec} style={{ marginBottom: 8 }}>
      <div style={{ ...C.reviewTitle, marginBottom: 2 }}>{sec}</div>
      {needed.map((n, i) => n.section !== sec ? null : (
        <div key={i} onClick={onToggle ? () => onToggle(i) : undefined}
          style={{ ...C.reviewRow, cursor: onToggle ? "pointer" : "default", padding: "7px 0", borderBottom: "1px solid #f1f5f9", opacity: crossed?.[i] ? 0.45 : 1 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {onToggle && <span style={{ width: 18, height: 18, borderRadius: 99, border: "2px solid #cbd5e1", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#16a34a", background: crossed?.[i] ? "#f0fdf4" : "#fff", flexShrink: 0 }}>{crossed?.[i] ? "✓" : ""}</span>}
            <span style={{ color: n.color || "#1e293b", fontWeight: n.color ? 700 : 400, textDecoration: crossed?.[i] ? "line-through" : "none" }}>{n.label}</span>
          </span>
          <span style={{ ...C.redBadge, textDecoration: crossed?.[i] ? "line-through" : "none" }}>{n.qty}</span>
        </div>
      ))}
    </div>
  ));
}

function RawList({ rows }) {
  const sections = [...new Set(rows.map(r => r.section))];
  return sections.map(sec => (
    <div key={sec} style={{ marginBottom: 8 }}>
      <div style={{ ...C.reviewTitle, marginBottom: 2 }}>{sec}</div>
      {rows.filter(r => r.section === sec).map((r, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "4px 0", fontSize: 13, color: "#1e293b", borderBottom: "1px solid #f1f5f9" }}>
          <span>{r.label}</span>
          <span style={{ textAlign: "right", color: "#475569" }}>{r.value}{r.need && <span style={{ color: "#dc2626", fontWeight: 600 }}> · need {r.need}</span>}</span>
        </div>
      ))}
    </div>
  ));
}

// ── APP ───────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState("home");

  // Supply Log state
  const [slStep,        setSLStep]        = useState(0);
  const [slSubmitting,  setSLSubmitting]  = useState(false);
  const [dcSubmitting,  setDCSubmitting]  = useState(false);
  const [slSetup,       setSLSetup]       = useState("");
  const [slPatients,    setSLPatients]    = useState(0);
  const [slDate,        setSLDate]        = useState(() => fmtDate(new Date()));
  const [autoQtys,      setAutoQtys]      = useState(() => Object.fromEntries(AUTO_ITEMS.map(i => [i.id, 0])));
  const [manualQtys,    setManualQtys]    = useState(() => Object.fromEntries(MANUAL_ITEMS.map(i => [i.id, 0])));
  const [rare,          setRare]          = useState(initRare);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [emergencyMeds, setEmergencyMeds] = useState(initEmergencyMeds);
  const [lowChecked,    setLowChecked]    = useState(() => Object.fromEntries(LOW_ITEMS.map(i => [i.id, false])));
  const [slInitials,    setSLInitials]    = useState("");
  const [slComments,    setSLComments]    = useState("");

  // Daily Check state
  const [dcSetup,    setDCSetup]    = useState("");
  const [dcDate,     setDCDate]     = useState(() => fmtDate(new Date()));
  const [dcValues,   setDCValues]   = useState(() => Object.fromEntries(DC_FIELDS.map(f => [f.id, ""])));
  const [dcAED,      setDCAED]      = useState("");
  const [dcScope,    setDCScope]    = useState(0);
  const [dcInitials, setDCInitials] = useState("");

  // Admin state
  const [supplySubs,    setSupplySubs]    = useState([]);
  const [dailySubs,     setDailySubs]     = useState([]);
  const [loadingAdmin,  setLoadingAdmin]  = useState(false);
  const [weekStart,     setWeekStart]     = useState(() => getMondayOfWeek(new Date()));
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [expandedSub,   setExpandedSub]   = useState(null);
  const [pinPrompt,     setPinPrompt]     = useState(null); // stores sub waiting for PIN
  const [pinValue,      setPinValue]      = useState("");
  const [pinError,      setPinError]      = useState(false);
  const [dcAdminSetup,  setDCAdminSetup]  = useState("");
  const [dcMonthStart,  setDCMonthStart]  = useState(() => getMonthStart(new Date()));

  // Setup Inventory Check state
  const [invStep,       setInvStep]       = useState(0);
  const [invSetup,      setInvSetup]      = useState("");
  const [invDate,       setInvDate]       = useState(() => fmtDate(new Date()));
  const [invAns,        setInvAns]        = useState({});
  const [invInitials,   setInvInitials]   = useState("");
  const [invSubmitting, setInvSubmitting] = useState(false);
  const [invMissing,    setInvMissing]    = useState(false);
  const [invReviewRaw,  setInvReviewRaw]  = useState(false);
  const [invSubs,       setInvSubs]       = useState([]);
  const [invAdminSetup, setInvAdminSetup] = useState("");
  const [tankAdminLoc,  setTankAdminLoc]  = useState("");
  const [tankAdminTab,  setTankAdminTab]  = useState("todo");
  const [tankStep,      setTankStep]      = useState(0);
  const [tankLoc,       setTankLoc]       = useState("");
  const [tankDate,      setTankDate]      = useState(() => fmtDate(new Date()));
  const [tankAns,       setTankAns]       = useState({});
  const [tankInitials,  setTankInitials]  = useState("");
  const [tankMissing,   setTankMissing]   = useState(false);
  const [resumePrompt,  setResumePrompt]  = useState(null); // { kind: "inv" | "tank", draft }

  const [invMonthStart, setInvMonthStart] = useState(() => getMonthStart(new Date()));
  const [invComments,   setInvComments]   = useState("");
  const [invNote,       setInvNote]       = useState("");
  const [invAdminTab,   setInvAdminTab]   = useState("todo");
  const [invCompleteFor, setInvCompleteFor] = useState(null);
  const [invCompleteInitials, setInvCompleteInitials] = useState("");
  const invSaveChain = useRef({});
  const [invRawOpen,    setInvRawOpen]    = useState({});

  const invType = SETUP_TYPE[invSetup];
  const invSections = invType ? INV_LAYOUTS[invType] : [];
  const invReviewStep = invSections.length + 1;
  const sectionDone = sec => sec.items.every(it => invItemDone(it, invAns[it.id]));

  useEffect(() => { if (screen === "inv-form") window.scrollTo(0, 0); }, [invStep, screen]);

  const goInvStep = (s) => { setInvMissing(false); setInvStep(s); };

  const invNext = () => {
    const sec = invSections[invStep - 1];
    // First tap highlights blanks; a second tap moves on anyway
    if (sec && !sectionDone(sec) && !invMissing) { setInvMissing(true); return; }
    goInvStep(invStep + 1);
  };

  const resetINV = () => {
    setInvStep(0); setInvSetup(""); setInvDate(fmtDate(new Date())); setInvAns({});
    setInvInitials(""); setInvMissing(false); setInvReviewRaw(false);
    setInvComments(""); setInvNote("");
    setScreen("home");
  };

  const submitINV = async (noteOnly = false) => {
    if (invSubmitting) return;
    setInvSubmitting(true);
    const ids = new Set(invSections.flatMap(s => s.items.map(i => i.id)).filter(Boolean));
    const answers = Object.fromEntries(Object.entries(invAns).filter(([k]) => ids.has(k)));
    const base = {
      id: Date.now().toString(), timestamp: new Date().toISOString(), date: invDate,
      setup: invSetup, setupType: invType, initials: invInitials.toUpperCase().trim(),
    };
    const entry = noteOnly
      ? { ...base, type: "note", note: invNote.trim(), answers: {}, needed: [] }
      : { ...base, type: "check", answers, needed: computeNeeded(invType, answers), comments: invComments.trim() };
    let failed = false;
    try {
      const { error } = await supabase.from("inventory_checks").insert({ id: entry.id, data: entry });
      if (error) failed = true;
    } catch { failed = true; }
    setInvSubmitting(false);
    if (failed) { alert("This didn't save. Check your connection and tap Submit again — your answers are still here."); return; }
    clearDraft("invDraft");
    setScreen("inv-success");
  };

  const loadInvSubs = async () => {
    setLoadingAdmin(true);
    try {
      const { data, error } = await supabase.from("inventory_checks").select("data").order("created_at", { ascending: false });
      if (!error && data) setInvSubs(data.map(r => r.data));
    } catch {}
    setLoadingAdmin(false);
  };

  useEffect(() => { if (screen === "inv-admin" || screen === "tank-admin") loadInvSubs(); }, [screen]);

  // Autosave the check in progress to this phone
  useEffect(() => {
    if (screen === "inv-form" && invSetup)
      writeDraft("invDraft", { setup: invSetup, date: invDate, ans: invAns, step: invStep, comments: invComments, note: invNote, initials: invInitials });
  }, [screen, invSetup, invDate, invAns, invStep, invComments, invNote, invInitials]);
  useEffect(() => {
    if (screen === "tank-form" && tankLoc)
      writeDraft("tankDraft", { loc: tankLoc, date: tankDate, ans: tankAns, step: tankStep, initials: tankInitials });
  }, [screen, tankLoc, tankDate, tankAns, tankStep, tankInitials]);
  const dcStarted = !!(dcSetup || dcAED || dcScope > 0 || Object.values(dcValues).some(v => v !== ""));
  useEffect(() => {
    if (screen === "daily-form" && dcStarted)
      writeDraft("dcDraft", { setup: dcSetup, date: dcDate, values: dcValues, aed: dcAED, scope: dcScope, initials: dcInitials });
  }, [screen, dcSetup, dcDate, dcValues, dcAED, dcScope, dcInitials]);

  // Opening a form: offer to resume a saved draft if this session hasn't started one
  const formScreen = { inv: "inv-form", tank: "tank-form", dc: "daily-form" };
  const sessionStarted = { inv: !!invSetup, tank: !!tankLoc, dc: dcStarted };
  const openForm = (kind) => {
    const d = !sessionStarted[kind] && readDraft(DRAFT_INFO[kind].key);
    if (d) { setResumePrompt({ kind, draft: d }); setScreen("resume"); }
    else setScreen(formScreen[kind]);
  };
  const openInvForm = () => openForm("inv");
  const openTankForm = () => openForm("tank");
  const openDailyForm = () => openForm("dc");

  const [deleteDraftKind, setDeleteDraftKind] = useState(null);
  const continueDraft = (kind) => {
    const d = readDraft(DRAFT_INFO[kind].key);
    if (!d) return;
    resumeDraft({ kind, draft: d });
  };
  const deleteDraft = (kind) => {
    clearDraft(DRAFT_INFO[kind].key);
    if (kind === "inv") resetINV(); else if (kind === "tank") resetTank(); else resetDC();
    setDeleteDraftKind(null);
  };
  const resumeDraft = (given) => {
    const { kind, draft: d } = given && given.kind ? given : resumePrompt;
    if (kind === "inv") {
      setInvSetup(d.setup); setInvDate(d.date); setInvAns(d.ans || {}); setInvStep(d.step || 0);
      setInvComments(d.comments || ""); setInvNote(d.note || ""); setInvInitials(d.initials || "");
    } else if (kind === "tank") {
      setTankLoc(d.loc); setTankDate(d.date); setTankAns(d.ans || {}); setTankStep(d.step || 0); setTankInitials(d.initials || "");
    } else {
      setDCSetup(d.setup || ""); setDCDate(d.date); setDCAED(d.aed || ""); setDCScope(d.scope || 0); setDCInitials(d.initials || "");
      setDCValues({ ...Object.fromEntries(DC_FIELDS.map(f => [f.id, ""])), ...(d.values || {}) });
    }
    setScreen(formScreen[kind]);
    setResumePrompt(null);
  };
  const startOver = () => {
    const kind = resumePrompt.kind;
    clearDraft(DRAFT_INFO[kind].key);
    setResumePrompt(null);
    setScreen(formScreen[kind]);
  };

  // Tanks Check (saved in the same table as inventory checks, marked type "tanks")
  const resetTank = () => {
    setTankStep(0); setTankLoc(""); setTankDate(fmtDate(new Date())); setTankAns({}); setTankInitials(""); setTankMissing(false);
    setScreen("home");
  };

  const submitTank = async () => {
    if (invSubmitting) return;
    if (!TANK_ITEMS.every(it => invItemDone(it, tankAns[it.id]))) { setTankMissing(true); return; }
    setInvSubmitting(true);
    const entry = {
      id: Date.now().toString(), timestamp: new Date().toISOString(), date: tankDate,
      type: "tanks", setup: tankLoc, setupType: "tanks", answers: tankAns,
      needed: computeNeeded("tanks", tankAns), initials: tankInitials.toUpperCase().trim(),
    };
    let failed = false;
    try {
      const { error } = await supabase.from("inventory_checks").insert({ id: entry.id, data: entry });
      if (error) failed = true;
    } catch { failed = true; }
    setInvSubmitting(false);
    if (failed) { alert("This didn't save. Check your connection and tap Submit again — your answers are still here."); return; }
    clearDraft("tankDraft");
    setScreen("tank-success");
  };

  // Save a change to one entry (cross-offs, complete, undo). Saves run in order per entry.
  const updateInvSub = (id, makePatch) => {
    let next = null, prev = null;
    setInvSubs(list => list.map(s => {
      if (s.id !== id) return s;
      prev = s; next = { ...s, ...makePatch(s) };
      return next;
    }));
    setTimeout(() => {
      if (!next) return;
      const data = next, before = prev;
      invSaveChain.current[id] = (invSaveChain.current[id] || Promise.resolve()).then(async () => {
        let failed = false;
        try {
          const { error } = await supabase.from("inventory_checks").update({ data }).eq("id", id);
          if (error) failed = true;
        } catch { failed = true; }
        if (failed) {
          setInvSubs(list => list.map(s => s.id === id ? before : s));
          alert("That change didn't save. Check your connection and try again.");
        }
      });
    }, 0);
  };

  // Cross-offs are saved on this phone only, so other people viewing the admin can't change them
  const [localCrossed, setLocalCrossed] = useState(() => {
    try { return JSON.parse(localStorage.getItem("crossedOff") || "{}"); } catch { return {}; }
  });
  const saveLocalCrossed = (next) => {
    setLocalCrossed(next);
    try { localStorage.setItem("crossedOff", JSON.stringify(next)); } catch {}
  };
  const toggleLocalCross = (id, i) => {
    const forEntry = { ...(localCrossed[id] || {}), [i]: !(localCrossed[id] || {})[i] };
    saveLocalCrossed({ ...localCrossed, [id]: forEntry });
  };
  // Once the list loads, drop cross-offs for entries that are completed or deleted
  useEffect(() => {
    if (!invSubs.length) return;
    const open = new Set(invSubs.filter(s => !s.completed).map(s => s.id));
    const kept = Object.fromEntries(Object.entries(localCrossed).filter(([id]) => open.has(id)));
    if (Object.keys(kept).length !== Object.keys(localCrossed).length) saveLocalCrossed(kept);
  }, [invSubs]);

  const confirmInvComplete = () => {
    const initials = invCompleteInitials.toUpperCase().trim();
    if (!initials || !invCompleteFor) return;
    updateInvSub(invCompleteFor.id, () => ({ completed: { initials, at: new Date().toISOString() } }));
    setInvCompleteFor(null);
  };

  // Supply Log helpers
  const applyPatients = (n, setup) => {
    const activeSetup = setup !== undefined ? setup : slSetup;
    setSLPatients(n);
    setAutoQtys(Object.fromEntries(AUTO_ITEMS.map(i => {
      if (i.id === "syr5" && activeSetup === "Dr. Roberts") return [i.id, n * 4];
      return [i.id, i.calc(n)];
    })));
  };

  const resetSL = () => {
    setSLStep(0); setSLSetup(""); setSLPatients(0); setSLDate(fmtDate(new Date()));
    setAutoQtys(Object.fromEntries(AUTO_ITEMS.map(i => [i.id, 0])));
    setManualQtys(Object.fromEntries(MANUAL_ITEMS.map(i => [i.id, 0])));
    setRare(initRare()); setEmergencyOpen(false); setEmergencyMeds(initEmergencyMeds());
    setLowChecked(Object.fromEntries(LOW_ITEMS.map(i => [i.id, false])));
    setSLInitials(""); setSLComments("");
    setScreen("home");
  };

  const submitSL = async () => {
    if (slSubmitting) return;
    setSLSubmitting(true);
    const entry = {
      id: Date.now().toString(), timestamp: new Date().toISOString(), date: slDate,
      setup: slSetup, patients: slPatients, autoQtys, manualQtys, rare,
      emergencyOpen, emergencyMeds, lowChecked,
      initials: slInitials.toUpperCase().trim(), comments: slComments.trim()
    };
    let failed = false;
    try {
      const { error } = await supabase.from("submissions").insert({ id: entry.id, data: entry });
      if (error) failed = true;
    } catch { failed = true; }
    setSLSubmitting(false);
    if (failed) { alert("This didn't save. Check your connection and tap Submit again — your answers are still here."); return; }
    setScreen("supply-success");
  };

  // Daily Check helpers
  const resetDC = () => {
    setDCSetup(""); setDCDate(fmtDate(new Date()));
    setDCValues(Object.fromEntries(DC_FIELDS.map(f => [f.id, ""])));
    setDCAED(""); setDCScope(0); setDCInitials("");
    setScreen("home");
  };

  const submitDC = async () => {
    if (dcSubmitting) return;
    setDCSubmitting(true);
    const entry = {
      id: Date.now().toString(), timestamp: new Date().toISOString(), date: dcDate,
      setup: dcSetup, ...dcValues, aed: dcAED, scopeBatteries: dcScope,
      initials: dcInitials.toUpperCase().trim()
    };
    let failed = false;
    try {
      const { error } = await supabase.from("daily_checks").insert({ id: entry.id, data: entry });
      if (error) failed = true;
    } catch { failed = true; }
    setDCSubmitting(false);
    if (failed) { alert("This didn't save. Check your connection and tap Submit again — your answers are still here."); return; }
    clearDraft("dcDraft");
    setScreen("daily-success");
  };

  // Admin loaders
  const loadSupplySubs = async () => {
    setLoadingAdmin(true);
    try {
      const { data, error } = await supabase.from("submissions").select("data").order("created_at", { ascending: false });
      if (!error && data) setSupplySubs(data.map(r => r.data));
    } catch {}
    setLoadingAdmin(false);
  };

  const loadDailySubs = async () => {
    setLoadingAdmin(true);
    try {
      const { data, error } = await supabase.from("daily_checks").select("data").order("created_at", { ascending: false });
      if (!error && data) setDailySubs(data.map(r => r.data));
    } catch {}
    setLoadingAdmin(false);
  };

  useEffect(() => {
    if (screen === "supply-admin") loadSupplySubs();
    if (screen === "daily-admin") loadDailySubs();
  }, [screen]);

  // Archive (replaces true delete)
  const deleteSub = async (id, table) => {
    try {
      const records = table === "submissions" ? supplySubs : table === "inventory_checks" ? invSubs : dailySubs;
      const record = records.find(s => s.id === id);
      if (record) {
        await supabase.from("archives").insert({ id: `${id}-${Date.now()}`, source_table: table, data: record });
      }
      await supabase.from(table).delete().eq("id", id);
      if (table === "submissions") setSupplySubs(prev => prev.filter(s => s.id !== id));
      else if (table === "inventory_checks") setInvSubs(prev => prev.filter(s => s.id !== id));
      else setDailySubs(prev => prev.filter(s => s.id !== id));
    } catch {}
    setConfirmDelete(null);
  };

  // PIN check for daily check deletions
  const handleDeletePress = (sub, table) => {
    if (table === "daily_checks") {
      setPinValue("");
      setPinError(false);
      setPinPrompt({ ...sub, _table: table });
    } else {
      setConfirmDelete({ ...sub, _table: table });
    }
  };

  const submitPin = () => {
    if (pinValue === "997756") {
      setPinPrompt(null);
      setPinValue("");
      setPinError(false);
      setConfirmDelete(pinPrompt);
    } else {
      setPinError(true);
      setPinValue("");
    }
  };

  // CSV helpers
  const toCSV = rows => rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");

  const downloadCSV = (csv, filename) => {
    const a = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })),
      download: filename
    });
    a.click();
  };

  // Supply Log CSV
  const buildSetupCSV = (setupName, setupSubs) => {
    setupSubs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    const dates = [...new Set(setupSubs.map(s => s.date))];
    const byDate = Object.fromEntries(dates.map(d => [d, setupSubs.filter(s => s.date === d)]));
    const fmtHeader = date => new Date(date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const daySum  = (date, fn) => byDate[date].reduce((a, s) => a + (fn(s) || 0), 0);
    const dayFlag = (date, fn) => byDate[date].some(fn) ? "LOW" : "";
    const blank   = dates.map(() => "");
    const rows = [];
    rows.push(["Supply", ...dates.map(fmtHeader), "Supply", "Weekly Total"]);
    const submitters = [...new Set(setupSubs.map(s => s.initials).filter(Boolean))].join(", ");
    rows.push(["Submitted by", ...dates.map(d => [...new Set(byDate[d].map(s => s.initials).filter(Boolean))].join(",")), "", submitters]);
    const patientCounts = dates.map(d => daySum(d, s => s.patients || 0));
    rows.push(["Patients", ...patientCounts, "Patients", patientCounts.reduce((a, b) => a + b, 0)]);
    rows.push(["", ...blank, "", ""]);
    rows.push(["AUTO-POPULATED ITEMS", ...blank, "", ""]);
    AUTO_ITEMS.forEach(item => {
      const counts = dates.map(d => daySum(d, s => s.autoQtys?.[item.id] || 0));
      rows.push([item.label, ...counts, item.label, counts.reduce((a, b) => a + b, 0)]);
    });
    rows.push(["", ...blank, "", ""]);
    rows.push(["MANUAL COUNT ITEMS", ...blank, "", ""]);
    MANUAL_ITEMS.forEach(item => {
      const counts = dates.map(d => daySum(d, s => s.manualQtys?.[item.id] || 0));
      rows.push([item.label, ...counts, item.label, counts.reduce((a, b) => a + b, 0)]);
    });
    rows.push(["", ...blank, "", ""]);
    const rareRows = [];
    RARE_ITEMS.forEach(item => {
      if (item.sizes) {
        item.sizes.forEach(sz => {
          const counts = dates.map(d => daySum(d, s => s.rare?.[item.id]?.checked ? (s.rare[item.id].sizeQtys?.[sz] || 0) : 0));
          if (counts.some(c => c > 0)) rareRows.push([`${item.label} ${sz}`, ...counts, `${item.label} ${sz}`, counts.reduce((a, b) => a + b, 0)]);
        });
      } else {
        const counts = dates.map(d => daySum(d, s => s.rare?.[item.id]?.checked ? (s.rare[item.id].qty || 0) : 0));
        if (counts.some(c => c > 0)) rareRows.push([item.label, ...counts, item.label, counts.reduce((a, b) => a + b, 0)]);
      }
    });
    EMERGENCY_MEDS.forEach(med => {
      const counts = dates.map(d => byDate[d].some(s => s.emergencyMeds?.[med.id]) ? 1 : 0);
      if (counts.some(c => c > 0)) rareRows.push([med.label, ...counts, med.label, counts.reduce((a, b) => a + b, 0)]);
    });
    if (rareRows.length > 0) {
      rows.push(["RARE / EMERGENCY ITEMS USED", ...blank, "", ""]);
      rareRows.forEach(r => rows.push(r));
      rows.push(["", ...blank, "", ""]);
    }
    const lowRows = LOW_ITEMS.map(item => {
      const flags = dates.map(d => dayFlag(d, s => s.lowChecked?.[item.id]));
      const count = flags.filter(f => f === "LOW").length;
      return count > 0 ? [item.label, ...flags, item.label, `${count}x flagged`] : null;
    }).filter(Boolean);
    if (lowRows.length > 0) {
      rows.push(["LOW STOCK FLAGS", ...blank, "", ""]);
      lowRows.forEach(r => rows.push(r));
    }
    const safeName = setupName.replace(/[^a-z0-9]/gi, "-").toLowerCase();
    return { csv: toCSV(rows), filename: `${safeName}-${fmtDate(weekStart)}.csv` };
  };

  const exportOne = (setupName) => {
    const end = new Date(weekStart); end.setDate(end.getDate() + 7);
    const setupSubs = supplySubs.filter(s => s.setup === setupName && new Date(s.timestamp) >= weekStart && new Date(s.timestamp) < end);
    if (!setupSubs.length) { alert("No submissions for this setup this week."); return; }
    const { csv, filename } = buildSetupCSV(setupName, setupSubs);
    downloadCSV(csv, filename);
  };

  const exportAll = () => {
    const end = new Date(weekStart); end.setDate(end.getDate() + 7);
    const filtered = supplySubs.filter(s => { const d = new Date(s.timestamp); return d >= weekStart && d < end; });
    if (!filtered.length) { alert("No submissions this week."); return; }
    const bySetup = {};
    filtered.forEach(s => { if (!bySetup[s.setup]) bySetup[s.setup] = []; bySetup[s.setup].push(s); });
    Object.entries(bySetup).forEach(([setupName, subs], idx) => {
      const { csv, filename } = buildSetupCSV(setupName, subs);
      setTimeout(() => downloadCSV(csv, filename), idx * 600);
    });
  };

  // Daily Check CSV
  const exportDailyCSV = (setupName) => {
    const end = new Date(dcMonthStart); end.setMonth(end.getMonth() + 1);
    const subs = dailySubs.filter(s => s.setup === setupName && new Date(s.timestamp) >= dcMonthStart && new Date(s.timestamp) < end);
    if (!subs.length) { alert("No entries for this setup this month."); return; }
    subs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    const headers = ["Date", "Time", "Initials", ...DC_FIELDS.map(f => f.label), "AED", "Scope Batteries"];
    const rows = [headers, ...subs.map(s => [
      s.date, fmtTime(s.timestamp), s.initials || "—",
      ...DC_FIELDS.map(f => s[f.id] ?? ""),
      s.aed || "", s.scopeBatteries ?? ""
    ])];
    const safeName = setupName.replace(/[^a-z0-9]/gi, "-").toLowerCase();
    const monthLabel = dcMonthStart.toLocaleDateString("en-US", { month: "short", year: "numeric" }).replace(" ", "-").toLowerCase();
    downloadCSV(toCSV(rows), `daily-check-${safeName}-${monthLabel}.csv`);
  };

  const PinModal = () => !pinPrompt ? null : (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 24 }}>
      <div style={{ background: "#fff", borderRadius: 16, padding: 24, maxWidth: 340, width: "100%", boxShadow: "0 8px 32px rgba(0,0,0,0.2)" }}>
        <div style={{ fontSize: 32, textAlign: "center", marginBottom: 12 }}>🔒</div>
        <h3 style={{ fontSize: 17, fontWeight: 700, textAlign: "center", margin: "0 0 8px", color: "#0f172a" }}>Enter PIN to delete</h3>
        <p style={{ fontSize: 13, color: "#94a3b8", textAlign: "center", margin: "0 0 20px" }}>Daily Check entries are PIN-protected</p>
        <input
          type="password" inputMode="numeric" pattern="[0-9]*" maxLength={6}
          value={pinValue} onChange={e => { setPinValue(e.target.value); setPinError(false); }}
          onKeyDown={e => e.key === "Enter" && submitPin()}
          placeholder="······"
          style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: `1.5px solid ${pinError ? "#dc2626" : "#e2e8f0"}`, fontSize: 24, fontWeight: 700, textAlign: "center", letterSpacing: "0.3em", outline: "none", boxSizing: "border-box", marginBottom: 8 }}
          autoFocus
        />
        {pinError && <p style={{ color: "#dc2626", fontSize: 13, textAlign: "center", margin: "0 0 12px", fontWeight: 600 }}>Incorrect PIN. Try again.</p>}
        <div style={{ display: "flex", gap: 10, marginTop: pinError ? 0 : 12 }}>
          <button onClick={() => { setPinPrompt(null); setPinValue(""); setPinError(false); }}
            style={{ ...C.ghostBtn, flex: 1, padding: "11px 0", borderRadius: 10, textAlign: "center" }}>Cancel</button>
          <button onClick={submitPin}
            style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "none", background: "#0891b2", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
            Continue
          </button>
        </div>
      </div>
    </div>
  );

  const DeleteModal = () => !confirmDelete ? null : (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 24 }}>
      <div style={{ background: "#fff", borderRadius: 16, padding: 24, maxWidth: 340, width: "100%", boxShadow: "0 8px 32px rgba(0,0,0,0.2)" }}>
        <div style={{ fontSize: 32, textAlign: "center", marginBottom: 12 }}>🗑</div>
        <h3 style={{ fontSize: 17, fontWeight: 700, textAlign: "center", margin: "0 0 8px", color: "#0f172a" }}>Delete this entry?</h3>
        <p style={{ fontSize: 14, color: "#64748b", textAlign: "center", margin: "0 0 4px" }}>
          {confirmDelete.setup} · {new Date(confirmDelete.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
        </p>
        <p style={{ fontSize: 13, color: "#94a3b8", textAlign: "center", margin: "0 0 20px" }}>
          {fmtTime(confirmDelete.timestamp)} · {confirmDelete.initials || "—"}
        </p>
        <p style={{ fontSize: 12, color: "#dc2626", textAlign: "center", fontWeight: 600, margin: "0 0 20px" }}>This cannot be undone.</p>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => setConfirmDelete(null)} style={{ ...C.ghostBtn, flex: 1, padding: "11px 0", borderRadius: 10, textAlign: "center" }}>Cancel</button>
          <button onClick={() => deleteSub(confirmDelete.id, confirmDelete._table)}
            style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "none", background: "#dc2626", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
            Yes, Delete
          </button>
        </div>
      </div>
    </div>
  );

  // ── HOME ──────────────────────────────────────────────────────────

  if (screen === "home") return (
    <div style={C.page}>
      <div style={C.card}>
        <h1 style={{ ...C.title, fontSize: 22, marginBottom: 4 }}>Anesthesia Supply Tracker</h1>
        <p style={{ fontSize: 13, color: "#94a3b8", marginBottom: 28 }}>Select a section to continue</p>

        <button onClick={openDailyForm} style={C.homeBtn}>
          <div style={{ ...C.homeBtnIcon, background: "#e0f2fe" }}>🩺</div>
          <div style={{ flex: 1, textAlign: "left" }}>
            <div style={C.homeBtnTitle}>Daily Check</div>
            <div style={C.homeBtnSub}>Beginning of day</div>
          </div>
          <span style={C.homeBtnArrow}>→</span>
        </button>

        {SHOW_SUPPLY_LOG && (
        <button onClick={() => setScreen("supply-form")} style={{ ...C.homeBtn, marginTop: 12 }}>
          <div style={{ ...C.homeBtnIcon, background: "#dcfce7" }}>📦</div>
          <div style={{ flex: 1, textAlign: "left" }}>
            <div style={C.homeBtnTitle}>Supply Log</div>
            <div style={C.homeBtnSub}>End of day</div>
          </div>
          <span style={C.homeBtnArrow}>→</span>
        </button>
        )}

        <button onClick={openInvForm} style={{ ...C.homeBtn, marginTop: 12 }}>
          <div style={{ ...C.homeBtnIcon, background: "#ede9fe" }}>📋</div>
          <div style={{ flex: 1, textAlign: "left" }}>
            <div style={C.homeBtnTitle}>Setup Inventory Check</div>
          </div>
          <span style={C.homeBtnArrow}>→</span>
        </button>

        <button onClick={openTankForm} style={{ ...C.homeBtn, marginTop: 12 }}>
          <div style={{ ...C.homeBtnIcon, background: "#ffedd5" }}>🫧</div>
          <div style={{ flex: 1, textAlign: "left" }}>
            <div style={C.homeBtnTitle}>Tanks Check</div>
          </div>
          <span style={C.homeBtnArrow}>→</span>
        </button>

        {(() => {
          const drafts = ["dc", "inv", "tank"].map(k => [k, readDraft(DRAFT_INFO[k].key)]).filter(([, d]) => d);
          if (!drafts.length) return null;
          return <>
            <div style={{ ...C.adminSection, marginTop: 24 }}>Unfinished</div>
            {drafts.map(([kind, d]) => {
              const saved = new Date(d.savedAt);
              const sameDay = saved.toDateString() === new Date().toDateString();
              const when = sameDay ? fmtTime(saved) : `${saved.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} ${fmtTime(saved)}`;
              const accent = DRAFT_INFO[kind].accent;
              return (
                <div key={kind} style={{ display: "flex", alignItems: "center", gap: 8, border: `1.5px dashed ${accent}`, borderRadius: 12, padding: "4px 4px 4px 0", marginBottom: 8, background: DRAFT_INFO[kind].bg }}>
                  <button onClick={() => continueDraft(kind)}
                    style={{ flex: 1, display: "flex", alignItems: "center", gap: 10, background: "none", border: "none", cursor: "pointer", textAlign: "left", padding: "8px 12px" }}>
                    <span style={{ fontSize: 20 }}>📝</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: 11, fontWeight: 700, color: accent, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        {DRAFT_INFO[kind].title}
                      </span>
                      <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: "#0f172a" }}>{d.setup || d.loc || "No setup picked yet"}</span>
                      <span style={{ display: "block", fontSize: 12, color: "#64748b" }}>{draftWhere(kind, d)} · saved {when}</span>
                    </span>
                    <span style={{ fontSize: 18, fontWeight: 700, color: accent, flexShrink: 0 }}>→</span>
                  </button>
                  <button onClick={() => setDeleteDraftKind(kind)} aria-label="Delete draft"
                    style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#94a3b8", padding: "6px 10px" }}>×</button>
                </div>
              );
            })}
          </>;
        })()}

        {deleteDraftKind && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 24 }}>
            <div style={{ background: "#fff", borderRadius: 16, padding: 24, maxWidth: 340, width: "100%", boxShadow: "0 8px 32px rgba(0,0,0,0.2)", textAlign: "center" }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>🗑</div>
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: "0 0 8px", color: "#0f172a" }}>Delete this draft?</h3>
              <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 20px" }}>The answers saved so far will be erased. Nothing has been submitted yet.</p>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setDeleteDraftKind(null)} style={{ ...C.ghostBtn, flex: 1, padding: "11px 0", borderRadius: 10 }}>Keep it</button>
                <button onClick={() => deleteDraft(deleteDraftKind)}
                  style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "none", background: "#dc2626", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Delete</button>
              </div>
            </div>
          </div>
        )}

        <div style={{ ...C.adminSection, marginTop: 24 }}>Admin</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button onClick={() => setScreen("daily-admin")} style={{ ...C.ghostBtn, flex: "1 1 120px", textAlign: "center" }}>Daily Check</button>
          {SHOW_SUPPLY_LOG && <button onClick={() => setScreen("supply-admin")} style={{ ...C.ghostBtn, flex: "1 1 120px", textAlign: "center" }}>Supply Log</button>}
          <button onClick={() => setScreen("inv-admin")} style={{ ...C.ghostBtn, flex: "1 1 120px", textAlign: "center" }}>Inventory Check</button>
          <button onClick={() => setScreen("tank-admin")} style={{ ...C.ghostBtn, flex: "1 1 120px", textAlign: "center" }}>Tanks</button>
        </div>
      </div>
    </div>
  );

  // ── DAILY CHECK FORM ──────────────────────────────────────────────

  if (screen === "daily-form") {
    const canSubmit = dcSetup && dcInitials.trim();
    return (
      <div style={C.page}>
        <div style={C.card}>
          <div style={C.topBar}>
            <div>
              <h1 style={C.title}>Daily Check</h1>
              <div style={C.stepIndicatorLabel}>Beginning of day</div>
            </div>
            <button onClick={() => setScreen("home")} style={C.ghostBtn}>← Back</button>
          </div>

          <div style={C.label}>Date</div>
          <input type="date" value={dcDate} onChange={e => setDCDate(e.target.value)}
            style={{ ...C.initialsInput, fontSize: 15, letterSpacing: 0, fontWeight: 500, marginBottom: 20 }} />

          <div style={C.label}>Which setup?</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
            {SETUPS.map(opt => (
              <button key={opt} style={{ ...C.chip, ...(dcSetup === opt ? C.chipOn : {}) }} onClick={() => setDCSetup(opt)}>{opt}</button>
            ))}
          </div>

          <div style={C.label}>Controlled Substances / Gases</div>
          <p style={C.hint}>Amount on hand at start of day.</p>
          {DC_FIELDS.map(field => (
            <div key={field.id} style={C.row}>
              <label style={{ fontSize: 15, color: "#1e293b" }}>{field.label}</label>
              <input
                type="number" inputMode="numeric" pattern="[0-9]*"
                value={dcValues[field.id]}
                onChange={e => setDCValues(p => ({ ...p, [field.id]: e.target.value }))}
                style={{ width: 80, padding: "7px 10px", borderRadius: 8, border: "1.5px solid #e2e8f0", fontSize: 16, fontWeight: 600, textAlign: "center", outline: "none" }}
                placeholder="—"
              />
            </div>
          ))}

          <div style={{ ...C.row, flexDirection: "column", alignItems: "flex-start", gap: 10, paddingTop: 12 }}>
            <span style={{ fontSize: 15, color: "#1e293b" }}>AED</span>
            <div style={{ display: "flex", gap: 10 }}>
              {["Pass", "Fail"].map(opt => (
                <button key={opt}
                  onClick={() => setDCAED(dcAED === opt.toLowerCase() ? "" : opt.toLowerCase())}
                  style={{
                    padding: "8px 28px", borderRadius: 8, border: "2px solid",
                    borderColor: dcAED === opt.toLowerCase() ? (opt === "Pass" ? "#16a34a" : "#dc2626") : "#e2e8f0",
                    background: dcAED === opt.toLowerCase() ? (opt === "Pass" ? "#f0fdf4" : "#fff5f5") : "#fff",
                    color: dcAED === opt.toLowerCase() ? (opt === "Pass" ? "#16a34a" : "#dc2626") : "#475569",
                    fontWeight: 600, fontSize: 14, cursor: "pointer"
                  }}>
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div style={C.row}>
            <span style={{ fontSize: 15, color: "#1e293b" }}>Scope Rechargeable Batteries</span>
            <Stepper value={dcScope} onChange={setDCScope} max={9} />
          </div>

          <div style={{ ...C.label, marginTop: 20 }}>Your initials</div>
          <input type="text" maxLength={9} placeholder="e.g. JD or JD,MK"
            value={dcInitials} onChange={e => setDCInitials(e.target.value)}
            style={C.initialsInput} />

          <button onClick={submitDC}
            style={{ ...C.primaryBtn, background: "#0891b2", ...(!canSubmit || dcSubmitting ? C.disabledBtn : {}) }}
            disabled={!canSubmit || dcSubmitting}>
            {dcSubmitting ? "Submitting…" : "Submit ✓"}
          </button>
        </div>
      </div>
    );
  }

  // ── DAILY CHECK SUCCESS ───────────────────────────────────────────

  if (screen === "daily-success") return (
    <div style={C.page}>
      <div style={{ ...C.card, textAlign: "center", paddingTop: 48, paddingBottom: 48 }}>
        <div style={{ fontSize: 56, marginBottom: 12 }}>✅</div>
        <h2 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 6px" }}>Logged!</h2>
        <p style={{ color: "#718096", marginBottom: 32 }}>Daily check submitted for {dcSetup}</p>
        <button onClick={resetDC} style={{ ...C.primaryBtn, background: "#0891b2" }}>Back to Home</button>
      </div>
    </div>
  );

  // ── DAILY CHECK ADMIN ─────────────────────────────────────────────

  if (screen === "daily-admin") {
    const monthEnd = new Date(dcMonthStart); monthEnd.setMonth(monthEnd.getMonth() + 1);
    const monthSubs = dailySubs
      .filter(s => dcAdminSetup && s.setup === dcAdminSetup && new Date(s.timestamp) >= dcMonthStart && new Date(s.timestamp) < monthEnd)
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    const monthLabel = dcMonthStart.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    return (
      <div style={C.page}>
        <div style={C.card}>
          <div style={C.topBar}>
            <h1 style={C.title}>Daily Check Admin</h1>
            <button onClick={() => setScreen("home")} style={C.ghostBtn}>← Back</button>
          </div>

          <div style={C.label}>Select Setup</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
            {withHistory(dailySubs).map(opt => (
              <button key={opt} style={{ ...C.chip, ...(dcAdminSetup === opt ? C.chipOn : {}) }}
                onClick={() => setDCAdminSetup(opt)}>{opt}</button>
            ))}
          </div>

          {dcAdminSetup && <>
            <div style={C.weekNav}>
              <button onClick={() => { const d = new Date(dcMonthStart); d.setMonth(d.getMonth() - 1); setDCMonthStart(d); }} style={C.navArrow}>‹</button>
              <span style={C.weekLabel}>{monthLabel}</span>
              <button onClick={() => { const d = new Date(dcMonthStart); d.setMonth(d.getMonth() + 1); setDCMonthStart(d); }} style={C.navArrow}>›</button>
            </div>

            {loadingAdmin ? <p style={C.muted}>Loading…</p>
              : monthSubs.length === 0 ? (
                <div style={C.emptyState}>
                  <div style={{ fontSize: 36, marginBottom: 8 }}>📋</div>
                  <p style={C.muted}>No entries for {dcAdminSetup} in {monthLabel}.</p>
                </div>
              ) : monthSubs.map(sub => (
                <div key={sub.id} style={{ ...C.setupCard, marginBottom: 12 }}>
                  <div style={{ ...C.setupHeader, background: "#0891b2" }}>
                    <span style={{ fontWeight: 700 }}>
                      {new Date(sub.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                    </span>
                    <span style={C.setupMeta}>{new Date(sub.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" })} at {fmtTime(sub.timestamp)} · {sub.initials || "—"}</span>
                  </div>
                  <div style={{ padding: "10px 16px" }}>
                    {DC_FIELDS.map(f => sub[f.id] !== "" && sub[f.id] !== undefined && (
                      <div key={f.id} style={C.adminRow}>
                        <span>{f.label}</span><span style={C.blueBadge}>{sub[f.id]}</span>
                      </div>
                    ))}
                    {sub.aed && (
                      <div style={C.adminRow}>
                        <span>AED</span>
                        <span style={sub.aed === "pass" ? C.greenBadge : C.redBadge}>{sub.aed === "pass" ? "Pass ✓" : "Fail ✗"}</span>
                      </div>
                    )}
                    <div style={C.adminRow}>
                      <span>Scope Batteries</span><span style={C.blueBadge}>{sub.scopeBatteries}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 6 }}>
                      <button onClick={() => handleDeletePress(sub, "daily_checks")}
                        style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, color: "#cbd5e1" }}>🗑</button>
                    </div>
                  </div>
                </div>
              ))
            }

            {monthSubs.length > 0 && (
              <button onClick={() => exportDailyCSV(dcAdminSetup)}
                style={{ ...C.primaryBtn, background: "#0891b2", marginTop: 8 }}>
                Export CSV — {dcAdminSetup} ↓
              </button>
            )}
          </>}

          <PinModal />
          <DeleteModal />
        </div>
      </div>
    );
  }

  // ── SETUP INVENTORY CHECK FORM ────────────────────────────────────

  if (screen === "inv-form") {
    const steps = ["Setup", ...invSections.map(s => s.title), "Review"];
    const sec = invSections[invStep - 1];
    const incomplete = invSections.map((s, i) => ({ s, i })).filter(({ s }) => !sectionDone(s));
    const needed = invType ? computeNeeded(invType, invAns) : [];
    const canSubmit = invSetup && incomplete.length === 0 && invInitials.trim() && !invSubmitting;

    return (
      <div style={C.page}>
        <div style={C.card}>
          <div style={C.topBar}>
            <div>
              <h1 style={C.title}>Setup Inventory Check</h1>
              <div style={C.stepIndicatorLabel}>{invStep === -1 ? "Note only" : steps[invStep]}{invStep > 0 && invStep < invReviewStep ? ` · ${invStep} of ${invSections.length}` : ""}</div>
            </div>
            <button onClick={() => setScreen("home")} style={{ ...C.ghostBtn, fontSize: 12 }}>← Home</button>
          </div>

          {invSetup && invStep >= 0 && (
            <div style={{ display: "flex", gap: 4, marginBottom: 24 }}>
              {steps.map((_, i) => (
                <div key={i} onClick={() => goInvStep(i)} title={steps[i]}
                  style={{ flex: 1, height: 6, borderRadius: 99, cursor: "pointer", transition: "background 0.25s",
                    background: i === invStep ? "#7c3aed" : (i > 0 && i < invReviewStep && sectionDone(invSections[i - 1])) || i === 0 ? "#c4b5fd" : "#e2e8f0" }} />
              ))}
            </div>
          )}

          {invStep === 0 && <>
            <div style={C.label}>Date</div>
            <input type="date" value={invDate} onChange={e => setInvDate(e.target.value)}
              style={{ ...C.initialsInput, fontSize: 15, letterSpacing: 0, fontWeight: 500, marginBottom: 20 }} />
            <div style={C.label}>Select setup</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 28 }}>
              {SETUPS.map(opt => (
                <button key={opt} onClick={() => setInvSetup(opt)}
                  style={{ ...C.chip, borderRadius: 10, display: "flex", justifyContent: "space-between", padding: "10px 14px", ...(invSetup === opt ? C.invChipOn : {}) }}>
                  <span>{opt}</span><span style={{ fontSize: 12, opacity: 0.7 }}>{SETUP_TYPE_LABEL[SETUP_TYPE[opt]]}</span>
                </button>
              ))}
            </div>
            <button style={{ ...C.primaryBtn, background: "#7c3aed", ...(!invSetup ? C.disabledBtn : {}) }} disabled={!invSetup} onClick={() => goInvStep(1)}>Start inventory check →</button>
            <button disabled={!invSetup} onClick={() => goInvStep(-1)}
              style={{ ...C.ghostBtn, width: "100%", marginTop: 10, padding: "12px 0", borderRadius: 10, fontSize: 14, ...(!invSetup ? { opacity: 0.5, cursor: "not-allowed" } : {}) }}>
              Just send a note instead
            </button>
          </>}

          {invStep === -1 && invSetup && <>
            <div style={C.reviewBlock}>
              <div style={C.reviewTitle}>Setup & Date</div>
              <div style={C.reviewRow}><span>{invSetup}</span></div>
              <div style={{ ...C.reviewRow, color: "#94a3b8", fontSize: 13 }}>
                {new Date(invDate + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
              </div>
            </div>
            <div style={C.label}>Note for the stocker</div>
            <textarea placeholder="e.g. Monitor cable is fraying, need a replacement" value={invNote} onChange={e => setInvNote(e.target.value)}
              style={{ ...C.textArea, minHeight: 120 }} />
            <div style={C.label}>Your initials</div>
            <input type="text" maxLength={9} placeholder="e.g. JD or JD,MK"
              value={invInitials} onChange={e => setInvInitials(e.target.value)} style={C.initialsInput} />
            <div style={C.navRow}>
              <button onClick={() => goInvStep(0)} style={C.ghostBtn}>← Back</button>
              <button onClick={() => submitINV(true)} disabled={!invNote.trim() || !invInitials.trim() || invSubmitting}
                style={{ ...C.primaryBtn, flex: 1, background: "#16a34a", ...(!invNote.trim() || !invInitials.trim() || invSubmitting ? C.disabledBtn : {}) }}>
                {invSubmitting ? "Sending…" : "Send note ✓"}
              </button>
            </div>
          </>}

          {sec && <>
            <div style={{ fontSize: 17, fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>{sec.title}</div>
            <p style={C.hint}>Every item needs an answer.</p>
            {sec.items.map((it, i) => (
              <InvItem key={(it.id || it.label) + i} item={it} a={invAns[it.id]} missing={invMissing}
                set={v => setInvAns(p => ({ ...p, [it.id]: v }))} />
            ))}
            {invMissing && !sectionDone(sec) && (
              <p style={{ color: "#dc2626", fontSize: 13, fontWeight: 600, margin: "14px 0 0" }}>The highlighted items still need an answer. Tap Next again to skip for now. You'll need to fill them in before submitting.</p>
            )}
            <div style={C.navRow}>
              <button onClick={() => goInvStep(invStep - 1)} style={C.ghostBtn}>← Back</button>
              <button onClick={invNext} style={{ ...C.primaryBtn, flex: 1, background: "#7c3aed" }}>
                {invStep === invSections.length ? "Review →" : "Next →"}
              </button>
            </div>
          </>}

          {invStep === invReviewStep && invSetup && <>
            <div style={C.reviewBlock}>
              <div style={C.reviewTitle}>Setup & Date</div>
              <div style={C.reviewRow}><span>{invSetup}</span><span style={{ fontSize: 12, color: "#94a3b8" }}>{SETUP_TYPE_LABEL[invType]}</span></div>
              <div style={{ ...C.reviewRow, color: "#94a3b8", fontSize: 13 }}>
                {new Date(invDate + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
              </div>
            </div>

            {incomplete.length > 0 && (
              <div style={{ ...C.reviewBlock, background: "#fff5f5" }}>
                <div style={{ ...C.reviewTitle, color: "#dc2626" }}>Still needs answers</div>
                {incomplete.map(({ s, i }) => (
                  <button key={s.title} onClick={() => { goInvStep(i + 1); setInvMissing(true); }}
                    style={{ ...C.ghostBtn, display: "block", width: "100%", textAlign: "left", marginTop: 6 }}>{s.title} →</button>
                ))}
              </div>
            )}

            <div style={C.reviewBlock}>
              <div style={C.reviewTitle}>What's needed</div>
              <NeededList needed={needed} />
            </div>

            <button onClick={() => setInvReviewRaw(v => !v)} style={{ ...C.ghostBtn, width: "100%", marginBottom: 12 }}>
              {invReviewRaw ? "Hide all answers ▲" : "Show all answers ▼"}
            </button>
            {invReviewRaw && <div style={C.reviewBlock}><RawList rows={rawRows(invType, invAns)} /></div>}

            <div style={C.label}>Comments (optional)</div>
            <textarea placeholder="Anything the stocker should know..." value={invComments} onChange={e => setInvComments(e.target.value)}
              style={C.textArea} />

            <div style={C.label}>Your initials</div>
            <input type="text" maxLength={9} placeholder="e.g. JD or JD,MK"
              value={invInitials} onChange={e => setInvInitials(e.target.value)} style={C.initialsInput} />

            <div style={C.navRow}>
              <button onClick={() => goInvStep(invStep - 1)} style={C.ghostBtn}>← Back</button>
              <button onClick={() => submitINV(false)} disabled={!canSubmit}
                style={{ ...C.primaryBtn, flex: 1, background: "#16a34a", ...(!canSubmit ? C.disabledBtn : {}) }}>
                {invSubmitting ? "Submitting…" : "Submit ✓"}
              </button>
            </div>
          </>}
        </div>
      </div>
    );
  }

  if (screen === "inv-success") return (
    <div style={C.page}>
      <div style={{ ...C.card, textAlign: "center", paddingTop: 48, paddingBottom: 48 }}>
        <div style={{ fontSize: 56, marginBottom: 12 }}>✅</div>
        <h2 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 6px" }}>Logged!</h2>
        <p style={{ color: "#718096", marginBottom: 32 }}>{invStep === -1 ? "Note sent" : "Inventory check submitted"} for {invSetup}</p>
        <button onClick={resetINV} style={{ ...C.primaryBtn, background: "#7c3aed" }}>Back to Home</button>
      </div>
    </div>
  );

  // ── RESUME A SAVED DRAFT ──────────────────────────────────────────

  if (screen === "resume" && resumePrompt) {
    const { kind, draft: d } = resumePrompt;
    const isInv = kind === "inv";
    const where = draftWhere(kind, d);
    const saved = new Date(d.savedAt);
    const savedLabel = `${saved.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} at ${fmtTime(saved)}`;
    const accent = DRAFT_INFO[kind].accent;
    return (
      <div style={C.page}>
        <div style={{ ...C.card, textAlign: "center", paddingTop: 36, paddingBottom: 32 }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}>📝</div>
          <h2 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 14px", color: "#0f172a" }}>You have an unfinished {DRAFT_INFO[kind].title.toLowerCase()}</h2>
          <div style={{ ...C.reviewBlock, textAlign: "left" }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: "#0f172a" }}>{d.setup || d.loc || "No setup picked yet"}</div>
            <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>{where}</div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 6 }}>Last saved {savedLabel}</div>
          </div>
          <button onClick={() => resumeDraft()} style={{ ...C.primaryBtn, background: accent, marginTop: 8 }}>Continue where I left off</button>
          <button onClick={startOver} style={{ ...C.ghostBtn, width: "100%", marginTop: 10, padding: "12px 0", borderRadius: 10, fontSize: 14 }}>
            Start over (deletes saved answers)
          </button>
          <button onClick={() => { setResumePrompt(null); setScreen("home"); }}
            style={{ background: "none", border: "none", color: "#94a3b8", fontSize: 13, marginTop: 14, cursor: "pointer" }}>← Home</button>
        </div>
      </div>
    );
  }

  // ── TANKS CHECK ───────────────────────────────────────────────────

  if (screen === "tank-form") return (
    <div style={C.page}>
      <div style={C.card}>
        <div style={C.topBar}>
          <div>
            <h1 style={C.title}>Tanks Check</h1>
            <div style={C.stepIndicatorLabel}>{tankStep === 0 ? "Location" : tankLoc}</div>
          </div>
          <button onClick={() => setScreen("home")} style={{ ...C.ghostBtn, fontSize: 12 }}>← Home</button>
        </div>

        {tankStep === 0 && <>
          <div style={C.label}>Date</div>
          <input type="date" value={tankDate} onChange={e => setTankDate(e.target.value)}
            style={{ ...C.initialsInput, fontSize: 15, letterSpacing: 0, fontWeight: 500, marginBottom: 20 }} />
          <div style={C.label}>Select location</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 28 }}>
            {TANK_LOCATIONS.map(opt => (
              <button key={opt} onClick={() => setTankLoc(opt)}
                style={{ ...C.chip, borderRadius: 10, textAlign: "left", padding: "10px 14px", ...(tankLoc === opt ? C.tankChipOn : {}) }}>{opt}</button>
            ))}
          </div>
          <button style={{ ...C.primaryBtn, background: "#ea580c", ...(!tankLoc ? C.disabledBtn : {}) }} disabled={!tankLoc} onClick={() => setTankStep(1)}>Next →</button>
        </>}

        {tankStep === 1 && <>
          <div style={{ fontSize: 17, fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>{tankLoc}</div>
          <p style={C.hint}>Enter the number of empties (how many are needed).</p>
          {TANK_ITEMS.map(it => (
            <InvItem key={it.id} item={it} a={tankAns[it.id]} missing={tankMissing}
              set={v => setTankAns(p => ({ ...p, [it.id]: v }))} />
          ))}
          {tankMissing && !TANK_ITEMS.every(it => invItemDone(it, tankAns[it.id])) && (
            <p style={{ color: "#dc2626", fontSize: 13, fontWeight: 600, margin: "12px 0 0" }}>Enter a number for each tank (0 if none).</p>
          )}
          <div style={{ ...C.label, marginTop: 20 }}>Your initials</div>
          <input type="text" maxLength={9} placeholder="e.g. JD or JD,MK"
            value={tankInitials} onChange={e => setTankInitials(e.target.value)} style={C.initialsInput} />
          <div style={C.navRow}>
            <button onClick={() => { setTankStep(0); setTankMissing(false); }} style={C.ghostBtn}>← Back</button>
            <button onClick={submitTank} disabled={!tankInitials.trim() || invSubmitting}
              style={{ ...C.primaryBtn, flex: 1, background: "#16a34a", ...(!tankInitials.trim() || invSubmitting ? C.disabledBtn : {}) }}>
              {invSubmitting ? "Submitting…" : "Submit ✓"}
            </button>
          </div>
        </>}
      </div>
    </div>
  );

  if (screen === "tank-success") return (
    <div style={C.page}>
      <div style={{ ...C.card, textAlign: "center", paddingTop: 48, paddingBottom: 48 }}>
        <div style={{ fontSize: 56, marginBottom: 12 }}>✅</div>
        <h2 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 6px" }}>Logged!</h2>
        <p style={{ color: "#718096", marginBottom: 32 }}>Tanks check submitted for {tankLoc}</p>
        <button onClick={resetTank} style={{ ...C.primaryBtn, background: "#ea580c" }}>Back to Home</button>
      </div>
    </div>
  );

  // ── SETUP INVENTORY CHECK ADMIN ───────────────────────────────────

  if (screen === "inv-admin" || screen === "tank-admin") {
    const isTanks = screen === "tank-admin";
    const adminSel = isTanks ? tankAdminLoc : invAdminSetup;
    const setAdminSel = isTanks ? setTankAdminLoc : setInvAdminSetup;
    const adminTab = isTanks ? tankAdminTab : invAdminTab;
    const setAdminTab = isTanks ? setTankAdminTab : setInvAdminTab;
    const pool = invSubs.filter(s => isTanks ? s.type === "tanks" : s.type !== "tanks");
    const fmtStamp = ts => `${new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" })} at ${fmtTime(ts)}`;
    const monthEnd = new Date(invMonthStart); monthEnd.setMonth(monthEnd.getMonth() + 1);
    const monthSubs = pool
      .filter(s => adminSel && s.setup === adminSel && new Date(s.timestamp) >= invMonthStart && new Date(s.timestamp) < monthEnd)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    const todoSubs = pool.filter(s => !s.completed).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    const monthLabel = invMonthStart.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    const exportInvCSV = () => {
      const rows = [["Date", "Submitted", "Initials", "Section", "Item", "Entered", "Needed"]];
      [...monthSubs].reverse().forEach(s => {
        const base = [s.date, fmtStamp(s.timestamp), s.initials || ""];
        if (s.type === "note") rows.push([...base, "Note", "", s.note || "", ""]);
        else rawRows(s.setupType, s.answers).forEach(r => rows.push([...base, r.section, r.label, r.value, r.need]));
        if (s.comments) rows.push([...base, "Comments", "", s.comments, ""]);
        if (s.completed) rows.push([...base, "Completed", s.completed.initials, fmtStamp(s.completed.at), ""]);
      });
      const safeName = adminSel.replace(/[^a-z0-9]/gi, "-").toLowerCase();
      const ml = invMonthStart.toLocaleDateString("en-US", { month: "short", year: "numeric" }).replace(" ", "-").toLowerCase();
      downloadCSV(toCSV(rows), `${isTanks ? "tanks" : "inventory"}-${safeName}-${ml}.csv`);
    };

    const tabBtn = (id, label) => (
      <button onClick={() => setAdminTab(id)}
        style={{ flex: 1, padding: "9px 0", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 14, fontWeight: 600,
          background: adminTab === id ? "#fff" : "transparent", color: adminTab === id ? "#6d28d9" : "#64748b",
          boxShadow: adminTab === id ? "0 1px 3px rgba(0,0,0,0.1)" : "none" }}>{label}</button>
    );

    const invCard = (sub, showSetup) => {
      const needed = sub.needed || [];
      const crossed = localCrossed[sub.id] || {};
      const doneCount = needed.filter((_, i) => crossed[i]).length;
      const isNote = sub.type === "note";
      return (
        <div key={sub.id} style={{ ...C.setupCard, marginBottom: 14, ...(sub.completed ? { opacity: 0.85 } : {}) }}>
          <div style={{ ...C.setupHeader, background: sub.completed ? "#64748b" : (isTanks ? "#ea580c" : "#7c3aed"), flexWrap: "wrap", gap: 4 }}>
            <span style={{ fontWeight: 700 }}>
              {showSetup && <>{sub.setup} · </>}
              {new Date(sub.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
            </span>
            <span style={C.setupMeta}>{fmtStamp(sub.timestamp)} · {sub.initials || "—"}</span>
          </div>
          <div style={{ padding: "10px 16px" }}>
            {isNote ? (
              <>
                <div style={{ ...C.adminSection, color: "#7c3aed" }}>Note only</div>
                <div style={{ fontSize: 14, color: "#1e293b", whiteSpace: "pre-wrap", background: "#f5f3ff", borderRadius: 8, padding: "10px 12px" }}>{sub.note}</div>
              </>
            ) : (
              <>
                {sub.comments && (
                  <div style={{ marginBottom: 10 }}>
                    <div style={C.adminSection}>Comments</div>
                    <div style={{ fontSize: 14, color: "#1e293b", whiteSpace: "pre-wrap", background: "#f5f3ff", borderRadius: 8, padding: "10px 12px" }}>{sub.comments}</div>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <span style={C.adminSection}>Needed</span>
                  {needed.length > 0 && <span style={{ fontSize: 11, color: "#94a3b8" }}>{doneCount} of {needed.length} done · tap to cross off (this phone only)</span>}
                </div>
                <NeededList needed={needed} crossed={crossed}
                  onToggle={i => toggleLocalCross(sub.id, i)} />
                <button onClick={() => setInvRawOpen(p => ({ ...p, [sub.id]: !p[sub.id] }))}
                  style={{ background: "none", border: "none", color: "#7c3aed", fontSize: 13, fontWeight: 600, cursor: "pointer", padding: "6px 0" }}>
                  {invRawOpen[sub.id] ? "Hide all entries ▲" : "Show all entries ▼"}
                </button>
                {invRawOpen[sub.id] && <div style={{ ...C.reviewBlock, marginTop: 4 }}><RawList rows={rawRows(sub.setupType, sub.answers)} /></div>}
              </>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 10, paddingTop: 10, borderTop: "1px solid #f1f5f9" }}>
              {sub.completed ? (
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 13, color: "#16a34a", fontWeight: 600 }}>✓ Completed by {sub.completed.initials} · {fmtStamp(sub.completed.at)}</span>
                  <button onClick={() => updateInvSub(sub.id, () => ({ completed: null }))}
                    style={{ ...C.ghostBtn, padding: "5px 10px", fontSize: 12 }}>Undo</button>
                </div>
              ) : (
                <button onClick={() => { setInvCompleteFor(sub); setInvCompleteInitials(""); }}
                  style={{ padding: "8px 14px", borderRadius: 8, border: "2px solid #16a34a", background: "#f0fdf4", color: "#16a34a", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                  Mark complete
                </button>
              )}
              <button onClick={() => handleDeletePress(sub, "inventory_checks")}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, color: "#cbd5e1" }}>🗑</button>
            </div>
          </div>
        </div>
      );
    };

    return (
      <div style={C.page}>
        <div style={C.card}>
          <div style={C.topBar}>
            <h1 style={C.title}>{isTanks ? "Tanks Admin" : "Inventory Check Admin"}</h1>
            <button onClick={() => setScreen("home")} style={C.ghostBtn}>← Back</button>
          </div>

          <div style={{ display: "flex", gap: 4, background: "#f1f5f9", borderRadius: 10, padding: 4, marginBottom: 20 }}>
            {tabBtn("todo", `To-do${todoSubs.length ? ` (${todoSubs.length})` : ""}`)}
            {tabBtn("setup", isTanks ? "By location" : "By setup")}
          </div>

          {adminTab === "todo" && (
            loadingAdmin ? <p style={C.muted}>Loading…</p>
              : todoSubs.length === 0 ? (
                <div style={C.emptyState}>
                  <div style={{ fontSize: 36, marginBottom: 8 }}>🎉</div>
                  <p style={C.muted}>Nothing to do. Every check is marked complete.</p>
                </div>
              ) : <>
                <p style={C.hint}>Not yet completed, all {isTanks ? "locations" : "setups"}. Oldest first.</p>
                {todoSubs.map(sub => invCard(sub, true))}
              </>
          )}

          {adminTab === "setup" && <>
            <div style={C.label}>{isTanks ? "Select Location" : "Select Setup"}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
              {withHistoryOf(isTanks ? TANK_LOCATIONS : SETUPS, pool).map(opt => (
                <button key={opt} style={{ ...C.chip, ...(adminSel === opt ? C.invChipOn : {}) }} onClick={() => setAdminSel(opt)}>{opt}</button>
              ))}
            </div>

            {adminSel && <>
              <div style={C.weekNav}>
                <button onClick={() => { const d = new Date(invMonthStart); d.setMonth(d.getMonth() - 1); setInvMonthStart(d); }} style={C.navArrow}>‹</button>
                <span style={C.weekLabel}>{monthLabel}</span>
                <button onClick={() => { const d = new Date(invMonthStart); d.setMonth(d.getMonth() + 1); setInvMonthStart(d); }} style={C.navArrow}>›</button>
              </div>

              {loadingAdmin ? <p style={C.muted}>Loading…</p>
                : monthSubs.length === 0 ? (
                  <div style={C.emptyState}>
                    <div style={{ fontSize: 36, marginBottom: 8 }}>📋</div>
                    <p style={C.muted}>No {isTanks ? "tank" : "inventory"} checks for {adminSel} in {monthLabel}.</p>
                  </div>
                ) : monthSubs.map(sub => invCard(sub, false))
              }

              {monthSubs.length > 0 && (
                <button onClick={exportInvCSV} style={{ ...C.primaryBtn, background: "#7c3aed", marginTop: 8 }}>Export CSV — {adminSel} ↓</button>
              )}
            </>}
          </>}

          {invCompleteFor && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 24 }}>
              <div style={{ background: "#fff", borderRadius: 16, padding: 24, maxWidth: 340, width: "100%", boxShadow: "0 8px 32px rgba(0,0,0,0.2)" }}>
                <div style={{ fontSize: 32, textAlign: "center", marginBottom: 12 }}>✅</div>
                <h3 style={{ fontSize: 17, fontWeight: 700, textAlign: "center", margin: "0 0 6px", color: "#0f172a" }}>Mark complete?</h3>
                <p style={{ fontSize: 13, color: "#94a3b8", textAlign: "center", margin: "0 0 16px" }}>
                  {invCompleteFor.setup} · {new Date(invCompleteFor.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </p>
                <div style={C.label}>Your initials</div>
                <input type="text" maxLength={9} placeholder="e.g. JD" autoFocus
                  value={invCompleteInitials} onChange={e => setInvCompleteInitials(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && invCompleteInitials.trim() && confirmInvComplete()}
                  style={C.initialsInput} />
                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={() => setInvCompleteFor(null)} style={{ ...C.ghostBtn, flex: 1, padding: "11px 0", borderRadius: 10 }}>Cancel</button>
                  <button onClick={confirmInvComplete} disabled={!invCompleteInitials.trim()}
                    style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "none", background: "#16a34a", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer", ...(!invCompleteInitials.trim() ? C.disabledBtn : {}) }}>
                    Complete
                  </button>
                </div>
              </div>
            </div>
          )}

          <PinModal />
          <DeleteModal />
        </div>
      </div>
    );
  }

  // ── SUPPLY LOG ADMIN ──────────────────────────────────────────────

  if (screen === "supply-admin") {
    const end = new Date(weekStart); end.setDate(end.getDate() + 7);
    const weekSubs = supplySubs.filter(s => { const d = new Date(s.timestamp); return d >= weekStart && d < end; });
    const allSetups = withHistory(supplySubs);
    const bySetup = Object.fromEntries(allSetups.map(s => [s, []]));
    weekSubs.forEach(s => { if (bySetup[s.setup]) bySetup[s.setup].push(s); });
    const activeSetups = allSetups.filter(s => bySetup[s].length > 0);
    const wkLabel = `${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${new Date(end - 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;

    return (
      <div style={C.page}>
        <div style={C.card}>
          <div style={C.topBar}>
            <h1 style={C.title}>Supply Log Admin</h1>
            <button onClick={() => setScreen("home")} style={C.ghostBtn}>← Back</button>
          </div>

          <div style={C.weekNav}>
            <button onClick={() => { const d = new Date(weekStart); d.setDate(d.getDate() - 7); setWeekStart(d); }} style={C.navArrow}>‹</button>
            <span style={C.weekLabel}>{wkLabel}</span>
            <button onClick={() => { const d = new Date(weekStart); d.setDate(d.getDate() + 7); setWeekStart(d); }} style={C.navArrow}>›</button>
          </div>

          {loadingAdmin ? <p style={C.muted}>Loading…</p>
            : activeSetups.length === 0 ? (
              <div style={C.emptyState}>
                <div style={{ fontSize: 36, marginBottom: 8 }}>📋</div>
                <p style={C.muted}>No submissions this week.</p>
              </div>
            ) : activeSetups.map(setupName => {
              const ss = bySetup[setupName];
              const totalPts = ss.reduce((a, s) => a + (s.patients || 0), 0);
              const autoTotals = Object.fromEntries(AUTO_ITEMS.map(i => [i.id, ss.reduce((a, s) => a + (s.autoQtys?.[i.id] || 0), 0)]));
              const manTotals  = Object.fromEntries(MANUAL_ITEMS.map(i => [i.id, ss.reduce((a, s) => a + (s.manualQtys?.[i.id] || 0), 0)]));
              const lowCounts  = Object.fromEntries(LOW_ITEMS.map(i => [i.id, ss.filter(s => s.lowChecked?.[i.id]).length]));
              const flaggedLow = LOW_ITEMS.filter(i => lowCounts[i.id] > 0);
              const rareLines  = RARE_ITEMS.flatMap(item => ss.flatMap(s => {
                const r = s.rare?.[item.id];
                if (!r?.checked) return [];
                if (item.sizes) return item.sizes.filter(sz => r.sizeQtys?.[sz] > 0).map(sz => `${item.label} ${sz} ×${r.sizeQtys[sz]}`);
                return r.qty > 0 ? [`${item.label} ×${r.qty}`] : [];
              }));
              const emergencyLines = EMERGENCY_MEDS.flatMap(med =>
                ss.some(s => s.emergencyMeds?.[med.id]) ? [med.label] : []
              );
              const submitters = [...new Set(ss.map(s => s.initials).filter(Boolean))].join(", ");

              return (
                <div key={setupName} style={C.setupCard}>
                  <div style={C.setupHeader}>
                    <span style={{ fontWeight: 700 }}>{setupName}</span>
                    <span style={C.setupMeta}>{ss.length} day{ss.length !== 1 ? "s" : ""} · {totalPts} patients{submitters ? ` · ${submitters}` : ""}</span>
                  </div>
                  <div style={{ padding: "12px 16px" }}>
                    <div style={C.adminSection}>Per-Patient Items</div>
                    {AUTO_ITEMS.map(i => autoTotals[i.id] > 0 && (
                      <div key={i.id} style={C.adminRow}><span>{i.label}</span><span style={C.blueBadge}>{autoTotals[i.id]}</span></div>
                    ))}
                    {MANUAL_ITEMS.map(i => manTotals[i.id] > 0 && (
                      <div key={i.id} style={C.adminRow}><span>{i.label}</span><span style={C.blueBadge}>{manTotals[i.id]}</span></div>
                    ))}
                    {(rareLines.length > 0 || emergencyLines.length > 0) && <>
                      <div style={{ ...C.adminSection, marginTop: 10 }}>Rare / Emergency Items</div>
                      {rareLines.map((l, i) => <div key={i} style={C.adminRow}><span>{l}</span></div>)}
                      {emergencyLines.map((l, i) => <div key={"em" + i} style={C.adminRow}><span style={{ color: "#dc2626" }}>{l}</span></div>)}
                    </>}
                    {flaggedLow.length > 0 && <>
                      <div style={{ ...C.adminSection, marginTop: 10, color: "#c53030" }}>Needs Restocking</div>
                      {flaggedLow.map(i => (
                        <div key={i.id} style={C.adminRow}>
                          <span>{i.label}{i.hint ? <span style={{ color: "#a0aec0", fontSize: 11, marginLeft: 6 }}>{i.hint}</span> : null}</span>
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                            <span style={C.redBadge}>flagged {lowCounts[i.id]}×</span>
                            {i.restock && <span style={{ fontSize: 11, color: "#dc2626", fontWeight: 600 }}>Bring {i.restock}</span>}
                          </div>
                        </div>
                      ))}
                    </>}
                    <div style={{ ...C.adminSection, marginTop: 14, borderTop: "1px solid #f1f5f9", paddingTop: 10 }}>Individual Submissions</div>
                    {ss.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)).map(sub => {
                      const isExpanded = expandedSub === sub.id;
                      const subAutoItems = AUTO_ITEMS.filter(i => sub.autoQtys?.[i.id] > 0);
                      const subManualItems = MANUAL_ITEMS.filter(i => sub.manualQtys?.[i.id] > 0);
                      const subRareLines = RARE_ITEMS.flatMap(item => {
                        const r = sub.rare?.[item.id];
                        if (!r?.checked) return [];
                        if (item.sizes) return item.sizes.filter(sz => r.sizeQtys?.[sz] > 0).map(sz => `${item.label} ${sz} ×${r.sizeQtys[sz]}`);
                        return r.qty > 0 ? [`${item.label} ×${r.qty}`] : [item.label];
                      });
                      const subEmergencyLines = EMERGENCY_MEDS.filter(m => sub.emergencyMeds?.[m.id]).map(m => m.label);
                      const subLowItems = LOW_ITEMS.filter(i => sub.lowChecked?.[i.id]);
                      return (
                        <div key={sub.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                          <div style={{ display: "flex", alignItems: "flex-start", padding: "8px 0", cursor: "pointer" }}
                            onClick={() => setExpandedSub(isExpanded ? null : sub.id)}>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <span style={{ fontSize: 13, fontWeight: 500, color: "#1e293b" }}>
                                  {new Date(sub.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                                </span>
                                <span style={{ fontSize: 11, color: "#94a3b8" }}>
                                  submitted {new Date(sub.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" })} at {fmtTime(sub.timestamp)}
                                </span>
                              </div>
                              <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 1 }}>
                                {sub.patients} patients · {sub.initials || "—"}
                                {sub.comments && <span style={{ fontStyle: "italic" }}> · "{sub.comments}"</span>}
                              </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                              <span style={{ fontSize: 11, color: "#94a3b8" }}>{isExpanded ? "▲" : "▼"}</span>
                              <button onClick={e => { e.stopPropagation(); handleDeletePress(sub, "submissions"); }}
                                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, color: "#cbd5e1", padding: "2px 4px" }}>🗑</button>
                            </div>
                          </div>
                          {isExpanded && (
                            <div style={{ background: "#f8fafc", borderRadius: 10, padding: "12px 14px", marginBottom: 10 }}>
                              {(subAutoItems.length > 0 || subManualItems.length > 0) && <>
                                <div style={C.reviewTitle}>Items Used</div>
                                {subAutoItems.map(i => (
                                  <div key={i.id} style={C.reviewRow}><span>{i.label}</span><span style={C.blueBadge}>{sub.autoQtys[i.id]}</span></div>
                                ))}
                                {subManualItems.map(i => (
                                  <div key={i.id} style={C.reviewRow}><span>{i.label}</span><span style={C.blueBadge}>{sub.manualQtys[i.id]}</span></div>
                                ))}
                              </>}
                              {(subRareLines.length > 0 || subEmergencyLines.length > 0) && <>
                                <div style={{ ...C.reviewTitle, marginTop: 10 }}>Rare / Emergency Items</div>
                                {subRareLines.map((l, i) => <div key={i} style={C.reviewRow}><span style={{ fontSize: 13 }}>{l}</span></div>)}
                                {subEmergencyLines.map((l, i) => <div key={"e"+i} style={C.reviewRow}><span style={{ fontSize: 13, color: "#dc2626" }}>{l}</span></div>)}
                              </>}
                              {subLowItems.length > 0 && <>
                                <div style={{ ...C.reviewTitle, marginTop: 10, color: "#dc2626" }}>Needs Restocking</div>
                                {subLowItems.map(i => (
                                  <div key={i.id} style={C.reviewRow}><span>{i.label}</span><span style={C.redBadge}>Low</span></div>
                                ))}
                              </>}
                              {subAutoItems.length === 0 && subManualItems.length === 0 && subRareLines.length === 0 && subEmergencyLines.length === 0 && subLowItems.length === 0 && (
                                <p style={{ fontSize: 13, color: "#94a3b8", margin: 0 }}>No items recorded.</p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          }

          <div style={{ marginTop: 16 }}>
            <div style={C.adminSection}>Export CSV</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {activeSetups.map(setupName => (
                <button key={setupName} onClick={() => exportOne(setupName)}
                  style={{ ...C.ghostBtn, width: "100%", textAlign: "left", padding: "10px 14px", borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>{setupName}</span>
                  <span style={{ fontSize: 12, color: "#94a3b8" }}>Download ↓</span>
                </button>
              ))}
              {activeSetups.length > 1 && (
                <button onClick={exportAll} style={{ ...C.primaryBtn, marginTop: 4 }}>
                  Download All ({activeSetups.length} files) ↓
                </button>
              )}
            </div>
          </div>

          <PinModal />
          <DeleteModal />
        </div>
      </div>
    );
  }

  // ── SUPPLY LOG SUCCESS ────────────────────────────────────────────

  if (screen === "supply-success") return (
    <div style={C.page}>
      <div style={{ ...C.card, textAlign: "center", paddingTop: 48, paddingBottom: 48 }}>
        <div style={{ fontSize: 56, marginBottom: 12 }}>✅</div>
        <h2 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 6px" }}>Logged!</h2>
        <p style={{ color: "#718096", marginBottom: 32 }}>Submitted for {slSetup}</p>
        <button onClick={resetSL} style={C.primaryBtn}>Back to Home</button>
        <button onClick={() => setScreen("supply-admin")} style={{ ...C.ghostBtn, marginTop: 12, width: "100%", padding: "11px 0", borderRadius: 10 }}>
          View Weekly Summary →
        </button>
      </div>
    </div>
  );

  // ── SUPPLY LOG FORM ───────────────────────────────────────────────

  const STEPS = ["Setup", "Items", "Rare Items", "Low Stock", "Review"];

  return (
    <div style={C.page}>
      <div style={C.card}>
        <div style={C.topBar}>
          <div>
            <h1 style={C.title}>Supply Log</h1>
            <div style={C.stepIndicatorLabel}>End of day · {STEPS[slStep]}</div>
          </div>
          <button onClick={() => setScreen("home")} style={{ ...C.ghostBtn, fontSize: 12 }}>← Home</button>
        </div>

        <div style={{ display: "flex", gap: 4, marginBottom: 24 }}>
          {STEPS.map((_, i) => (
            <div key={i} style={{ flex: 1, height: 3, borderRadius: 99, background: i <= slStep ? "#2563eb" : "#e2e8f0", transition: "background 0.25s" }} />
          ))}
        </div>

        {/* STEP 0 */}
        {slStep === 0 && <>
          <div style={C.label}>Date</div>
          <input type="date" value={slDate} onChange={e => setSLDate(e.target.value)}
            style={{ ...C.initialsInput, fontSize: 15, letterSpacing: 0, fontWeight: 500, marginBottom: 20 }} />
          <div style={C.label}>Which setup?</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
            {SETUPS.map(opt => (
              <button key={opt} style={{ ...C.chip, ...(slSetup === opt ? C.chipOn : {}) }} onClick={() => { setSLSetup(opt); applyPatients(slPatients, opt); }}>{opt}</button>
            ))}
          </div>
          <div style={C.label}>Number of patients today</div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 36 }}>
            <Stepper value={slPatients} onChange={applyPatients} />
            <span style={{ color: "#94a3b8", fontSize: 14 }}>patients</span>
          </div>
          <button style={{ ...C.primaryBtn, ...(!slSetup ? C.disabledBtn : {}) }} onClick={() => slSetup && setSLStep(1)}>Next →</button>
        </>}

        {/* STEP 1 */}
        {slStep === 1 && <>
          <div style={C.label}>Auto-populated items</div>
          <p style={C.hint}>Based on {slPatients} patient{slPatients !== 1 ? "s" : ""}. Adjust if today was different.</p>
          {AUTO_ITEMS.map(item => (
            <div key={item.id} style={C.row}>
              <div>
                <div style={{ fontSize: 15, color: "#1e293b" }}>{item.label}</div>
                <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 1 }}>{item.tag}</div>
              </div>
              <Stepper value={autoQtys[item.id]} onChange={v => setAutoQtys(p => ({ ...p, [item.id]: v }))} />
            </div>
          ))}
          <div style={{ ...C.label, marginTop: 20 }}>Manual count items</div>
          <p style={C.hint}>Enter how many were used today.</p>
          {MANUAL_ITEMS.map(item => (
            <div key={item.id} style={C.row}>
              <span style={{ fontSize: 15, color: "#1e293b" }}>{item.label}</span>
              <Stepper value={manualQtys[item.id]} onChange={v => setManualQtys(p => ({ ...p, [item.id]: v }))} />
            </div>
          ))}
          <div style={C.navRow}>
            <button onClick={() => setSLStep(0)} style={C.ghostBtn}>← Back</button>
            <button onClick={() => setSLStep(2)} style={{ ...C.primaryBtn, flex: 1 }}>Next →</button>
          </div>
        </>}

        {/* STEP 2 */}
        {slStep === 2 && <>
          <div style={C.label}>Rare items used today</div>
          <p style={C.hint}>Check anything that was used. Skip if nothing rare today.</p>
          {RARE_ITEMS.map(item => {
            const r = rare[item.id];
            const upd = patch => setRare(p => ({ ...p, [item.id]: { ...p[item.id], ...patch } }));
            return (
              <div key={item.id} style={{ marginBottom: 2 }}>
                <label style={C.checkRow}>
                  <input type="checkbox" checked={r.checked} onChange={e => upd({ checked: e.target.checked })}
                    style={{ width: 17, height: 17, accentColor: "#2563eb", cursor: "pointer", flexShrink: 0 }} />
                  <span style={{ fontSize: 15, color: r.checked ? "#1d4ed8" : "#1e293b", fontWeight: r.checked ? 600 : 400 }}>
                    {item.label}
                  </span>
                </label>
                {r.checked && (
                  <div style={{ paddingLeft: 31, marginBottom: 8, marginTop: 2 }}>
                    {item.sizes ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {item.sizes.map(sz => (
                          <div key={sz} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0" }}>
                            <span style={{ fontSize: 13, color: "#475569" }}>Size {sz}</span>
                            <Stepper value={r.sizeQtys[sz]} onChange={v => upd({ sizeQtys: { ...r.sizeQtys, [sz]: v } })} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ fontSize: 13, color: "#475569" }}>Quantity used</span>
                        <Stepper value={r.qty} onChange={v => upd({ qty: v })} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Emergency Meds */}
          <div style={{ marginTop: 4 }}>
            <label style={C.checkRow}>
              <input type="checkbox" checked={emergencyOpen} onChange={e => setEmergencyOpen(e.target.checked)}
                style={{ width: 17, height: 17, accentColor: "#dc2626", cursor: "pointer", flexShrink: 0 }} />
              <span style={{ fontSize: 15, color: emergencyOpen ? "#dc2626" : "#1e293b", fontWeight: 700 }}>
                OTHER EMERGENCY MEDS
              </span>
            </label>
            {emergencyOpen && (
              <div style={{ paddingLeft: 31, marginTop: 4 }}>
                {EMERGENCY_MEDS.map(med => (
                  <label key={med.id} style={{ ...C.checkRow, padding: "7px 0" }}>
                    <input type="checkbox" checked={emergencyMeds[med.id]}
                      onChange={e => setEmergencyMeds(p => ({ ...p, [med.id]: e.target.checked }))}
                      style={{ width: 16, height: 16, accentColor: "#dc2626", cursor: "pointer", flexShrink: 0 }} />
                    <span style={{ fontSize: 14, color: emergencyMeds[med.id] ? "#dc2626" : "#1e293b", fontWeight: emergencyMeds[med.id] ? 600 : 400 }}>
                      {med.label}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div style={C.navRow}>
            <button onClick={() => setSLStep(1)} style={C.ghostBtn}>← Back</button>
            <button onClick={() => setSLStep(3)} style={{ ...C.primaryBtn, flex: 1 }}>Next →</button>
          </div>
        </>}

        {/* STEP 3 */}
        {slStep === 3 && <>
          <div style={C.label}>Anything running low?</div>
          <p style={C.hint}>Check anything that needs restocking. Leave blank if everything's fine.</p>
          {LOW_ITEMS.map(item => (
            <label key={item.id} style={C.checkRow}>
              <input type="checkbox" checked={lowChecked[item.id]}
                onChange={e => setLowChecked(p => ({ ...p, [item.id]: e.target.checked }))}
                style={{ width: 17, height: 17, accentColor: "#dc2626", cursor: "pointer", flexShrink: 0 }} />
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, flex: 1 }}>
                <span style={{ fontSize: 15, color: lowChecked[item.id] ? "#dc2626" : "#1e293b", fontWeight: lowChecked[item.id] ? 600 : 400 }}>
                  {item.label}
                </span>
                {item.hint && <span style={{ fontSize: 11, color: "#94a3b8" }}>{item.hint}</span>}
              </div>
            </label>
          ))}
          <div style={C.navRow}>
            <button onClick={() => setSLStep(2)} style={C.ghostBtn}>← Back</button>
            <button onClick={() => setSLStep(4)} style={{ ...C.primaryBtn, flex: 1 }}>Review →</button>
          </div>
        </>}

        {/* STEP 4 */}
        {slStep === 4 && <>
          <div style={C.label}>Review & Submit</div>

          <div style={C.reviewBlock}>
            <div style={C.reviewTitle}>Setup & Date</div>
            <div style={C.reviewRow}>
              <span>{slSetup}</span>
              <span style={C.blueBadge}>{slPatients} patients</span>
            </div>
            <div style={{ ...C.reviewRow, color: "#94a3b8", fontSize: 13 }}>
              <span>{new Date(slDate + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</span>
            </div>
          </div>

          <div style={C.reviewBlock}>
            <div style={C.reviewTitle}>Items Used</div>
            {AUTO_ITEMS.filter(i => autoQtys[i.id] > 0).map(i => (
              <div key={i.id} style={C.reviewRow}><span>{i.label}</span><span style={C.blueBadge}>{autoQtys[i.id]}</span></div>
            ))}
            {MANUAL_ITEMS.filter(i => manualQtys[i.id] > 0).map(i => (
              <div key={i.id} style={C.reviewRow}><span>{i.label}</span><span style={C.blueBadge}>{manualQtys[i.id]}</span></div>
            ))}
            {AUTO_ITEMS.every(i => !autoQtys[i.id]) && MANUAL_ITEMS.every(i => !manualQtys[i.id]) && (
              <p style={{ color: "#94a3b8", fontSize: 13, margin: "4px 0" }}>None recorded</p>
            )}
          </div>

          {(RARE_ITEMS.some(i => rare[i.id].checked) || (emergencyOpen && EMERGENCY_MEDS.some(m => emergencyMeds[m.id]))) && (
            <div style={C.reviewBlock}>
              <div style={C.reviewTitle}>Rare / Emergency Items</div>
              {RARE_ITEMS.filter(i => rare[i.id].checked).map(item => {
                const r = rare[item.id];
                const lines = item.sizes
                  ? item.sizes.filter(sz => r.sizeQtys[sz] > 0).map(sz => `${item.label} ${sz} ×${r.sizeQtys[sz]}`)
                  : r.qty > 0 ? [`${item.label} ×${r.qty}`] : [item.label];
                return lines.map((l, i) => <div key={i} style={C.reviewRow}><span style={{ fontSize: 14 }}>{l}</span></div>);
              })}
              {emergencyOpen && EMERGENCY_MEDS.filter(m => emergencyMeds[m.id]).map(m => (
                <div key={m.id} style={C.reviewRow}><span style={{ fontSize: 14, color: "#dc2626" }}>{m.label}</span></div>
              ))}
            </div>
          )}

          {LOW_ITEMS.some(i => lowChecked[i.id]) && (
            <div style={C.reviewBlock}>
              <div style={{ ...C.reviewTitle, color: "#dc2626" }}>Needs Restocking</div>
              {LOW_ITEMS.filter(i => lowChecked[i.id]).map(i => (
                <div key={i.id} style={C.reviewRow}>
                  <span>{i.label}</span>
                  <span style={C.redBadge}>Low</span>
                </div>
              ))}
            </div>
          )}

          <div style={C.label}>Comments (optional)</div>
          <textarea
            placeholder="Any notes for the stocking person..."
            value={slComments} onChange={e => setSLComments(e.target.value)}
            style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: "1.5px solid #e2e8f0", fontSize: 14, outline: "none", marginBottom: 16, boxSizing: "border-box", color: "#0f172a", resize: "vertical", minHeight: 80, fontFamily: "inherit" }}
          />

          <div style={C.label}>Your initials</div>
          <input type="text" maxLength={9} placeholder="e.g. JD or JD,MK"
            value={slInitials} onChange={e => setSLInitials(e.target.value)}
            style={C.initialsInput} />

          <div style={C.navRow}>
            <button onClick={() => setSLStep(3)} style={C.ghostBtn}>← Back</button>
            <button onClick={submitSL}
              style={{ ...C.primaryBtn, flex: 1, background: "#16a34a", ...(!slInitials.trim() || slSubmitting ? C.disabledBtn : {}) }}
              disabled={!slInitials.trim() || slSubmitting}>
              {slSubmitting ? "Submitting…" : "Submit ✓"}
            </button>
          </div>
        </>}
      </div>
    </div>
  );
}

// ── STYLES ────────────────────────────────────────────────────────

const C = {
  page: { minHeight: "100vh", background: "#f1f5f9", display: "flex", justifyContent: "center", padding: "20px 16px 40px", fontFamily: "'DM Sans', system-ui, sans-serif" },
  card: { background: "#fff", borderRadius: 18, padding: "22px 22px 28px", width: "100%", maxWidth: 460, alignSelf: "flex-start", boxShadow: "0 1px 3px rgba(0,0,0,0.07), 0 8px 24px rgba(0,0,0,0.06)" },
  topBar: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  title: { fontSize: 19, fontWeight: 700, margin: 0, color: "#0f172a", letterSpacing: "-0.3px" },
  stepIndicatorLabel: { fontSize: 11, color: "#94a3b8", marginTop: 2, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.06em" },
  label: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#475569", marginBottom: 8 },
  hint: { fontSize: 12, color: "#94a3b8", margin: "0 0 10px" },
  row: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: "1px solid #f1f5f9" },
  checkRow: { display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderBottom: "1px solid #f1f5f9", cursor: "pointer" },
  navRow: { display: "flex", gap: 10, marginTop: 24 },
  reviewBlock: { background: "#f8fafc", borderRadius: 10, padding: "12px 14px", marginBottom: 12 },
  reviewTitle: { fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#94a3b8", marginBottom: 8 },
  reviewRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0", fontSize: 14, color: "#1e293b" },
  primaryBtn: { width: "100%", padding: "13px 0", borderRadius: 10, border: "none", background: "#2563eb", color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", letterSpacing: "-0.1px" },
  disabledBtn: { background: "#cbd5e1", cursor: "not-allowed" },
  ghostBtn: { padding: "8px 14px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontSize: 13, color: "#475569", fontWeight: 500 },
  chip: { padding: "7px 14px", borderRadius: 99, border: "2px solid #e2e8f0", background: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 500, color: "#475569" },
  textArea: { width: "100%", padding: "11px 14px", borderRadius: 10, border: "1.5px solid #e2e8f0", fontSize: 14, outline: "none", marginBottom: 16, boxSizing: "border-box", color: "#0f172a", resize: "vertical", minHeight: 80, fontFamily: "inherit" },
  tankChipOn: { borderColor: "#ea580c", background: "#fff7ed", color: "#c2410c" },
  invChipOn: { borderColor: "#7c3aed", background: "#f5f3ff", color: "#6d28d9" },
  chipOn: { borderColor: "#2563eb", background: "#eff6ff", color: "#1d4ed8" },
  stepBtn: { width: 30, height: 30, borderRadius: 7, border: "1px solid #e2e8f0", background: "#f8fafc", fontSize: 17, cursor: "pointer", color: "#334155", display: "inline-flex", alignItems: "center", justifyContent: "center", lineHeight: 1 },
  stepVal: { minWidth: 26, textAlign: "center", fontWeight: 700, fontSize: 16, color: "#0f172a" },
  blueBadge:  { background: "#eff6ff", color: "#1d4ed8", fontWeight: 700, fontSize: 12, padding: "2px 10px", borderRadius: 99 },
  greenBadge: { background: "#f0fdf4", color: "#16a34a", fontWeight: 700, fontSize: 12, padding: "2px 10px", borderRadius: 99 },
  redBadge:   { background: "#fff5f5", color: "#dc2626", fontWeight: 700, fontSize: 12, padding: "2px 10px", borderRadius: 99 },
  muted: { textAlign: "center", color: "#94a3b8", padding: "24px 0" },
  emptyState: { textAlign: "center", padding: "32px 0" },
  weekNav: { display: "flex", alignItems: "center", justifyContent: "center", gap: 16, marginBottom: 20 },
  weekLabel: { fontWeight: 600, fontSize: 14, color: "#0f172a" },
  navArrow: { padding: "4px 12px", borderRadius: 7, border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontSize: 18, color: "#475569" },
  setupCard: { border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden", marginBottom: 16 },
  setupHeader: { background: "#2563eb", color: "#fff", padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" },
  setupMeta: { fontSize: 12, opacity: 0.85 },
  adminSection: { fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#94a3b8", marginBottom: 6 },
  adminRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "1px solid #f1f5f9", fontSize: 13, color: "#1e293b" },
  initialsInput: { width: "100%", padding: "11px 14px", borderRadius: 10, border: "1.5px solid #e2e8f0", fontSize: 20, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", outline: "none", marginBottom: 16, boxSizing: "border-box", color: "#0f172a" },
  homeBtn: { width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", borderRadius: 14, border: "2px solid #e2e8f0", background: "#fff", cursor: "pointer" },
  homeBtnIcon: { fontSize: 26, width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 10, flexShrink: 0 },
  homeBtnTitle: { fontSize: 16, fontWeight: 700, color: "#0f172a", marginBottom: 2 },
  homeBtnSub: { fontSize: 12, color: "#94a3b8" },
  homeBtnArrow: { fontSize: 18, color: "#cbd5e1" },
};
