/* Dual Care — script.js
   Port of the Flutter v4 app: protocols, safety engine, triage, analytics,
   purchase links, SVG charts and views. No dependencies.

   SAFETY: dosage strings are display-only adult OTC label values. The engine
   never computes a dose; paediatric, pregnancy, elderly, severe or prolonged
   cases escalate instead. Clinical content must be reviewed by a doctor and a
   registered BAMS practitioner before real use. */

"use strict";

/* ============================================================
   DATA
   ============================================================ */

const SYMPTOMS = [
  { id: "fever", label: "Fever", cat: "General" },
  { id: "headache", label: "Headache", cat: "General" },
  { id: "body_ache", label: "Body ache", cat: "General" },
  { id: "cold", label: "Runny nose / congestion", cat: "Respiratory" },
  { id: "cough_dry", label: "Dry cough", cat: "Respiratory" },
  { id: "sore_throat", label: "Sore throat", cat: "Respiratory" },
  { id: "acidity", label: "Acidity / heartburn", cat: "Digestive" },
  { id: "constipation", label: "Constipation", cat: "Digestive" },
  { id: "bloating", label: "Bloating / indigestion", cat: "Digestive" },
  { id: "stress", label: "Stress / poor sleep", cat: "Mental" },
];
const SEV = ["mild", "moderate", "severe"];
const SEV_LABEL = { mild: "Mild", moderate: "Moderate", severe: "Severe" };
const sevIdx = (s) => SEV.indexOf(s);
const symLabel = (id) => (SYMPTOMS.find((s) => s.id === id) || { label: id }).label;

const CONDITIONS = {
  acidity: "Acidity / ulcer",
  asthma: "Asthma",
  kidney: "Kidney disease",
  liver: "Liver disease",
  hypertension: "High BP",
  diabetes: "Diabetes",
};

const R = (id, title, track, rationale, usage, max, cautions = [], cls = null) => ({
  id, title, track, rationale, usage, max, cautions, cls,
});
const A = "allopathic", Y = "ayurvedic";

const PROTOCOLS = {
  fever: {
    allo: [R("paracetamol", "Paracetamol (acetaminophen)", A, "Reduces fever and eases associated aches.",
      "500–650 mg, up to every 6 hours. Do not exceed 3 g in 24 hours.", "Stop after 3 days of continuous use.",
      ["Do not combine with any other product containing paracetamol — most combination cold/flu sachets already include it.",
       "Avoid with alcohol or existing liver disease."], "paracetamol")],
    ayur: [R("tulsi_ginger", "Tulsi and ginger decoction", Y,
      "Traditionally used as a diaphoretic to support the body through a fever and keep fluids up.",
      "5–6 tulsi leaves + 1 inch crushed ginger simmered in water, 2–3 cups a day.", "Reassess after 3 days.",
      ["Ginger may worsen heartburn in some people."])],
    flags: [
      ["Fever above 103°F / 39.4°C", "See a doctor today."],
      ["Fever lasting more than 3 days", "Needs evaluation — could be dengue, typhoid, malaria or bacterial infection."],
      ["Fever with stiff neck, rash, confusion or breathlessness", "Seek emergency care now."],
    ],
    life: ["Fluids every hour — water, ORS, thin dal or rice water.", "Rest; avoid exertion until 24 hours fever-free."],
  },
  headache: {
    allo: [
      R("paracetamol_h", "Paracetamol (acetaminophen)", A, "First-line for tension-type headache.",
        "500–650 mg, up to every 6 hours. Max 3 g in 24 hours.",
        "No more than 2–3 days per week — frequent use causes medication-overuse headache.",
        ["Do not stack with other paracetamol-containing products."], "paracetamol"),
      R("ibuprofen_h", "Ibuprofen", A, "Alternative if paracetamol is not enough.",
        "200–400 mg with food, up to every 8 hours.", "Maximum 3 days without medical advice.",
        ["Avoid with stomach ulcers, acidity, asthma, kidney disease, or in the third trimester of pregnancy.",
         "Always take with food."], "nsaid"),
    ],
    ayur: [R("brahmi", "Brahmi / peppermint temple application", Y,
      "Traditionally used for vata-type tension headache; cooling and calming to the head region.",
      "A few drops of diluted oil massaged at temples and nape.", "As needed.",
      ["Patch-test first; keep away from eyes."])],
    flags: [
      ['Sudden, severe "worst headache of my life"', "Emergency — go to hospital immediately."],
      ["Headache with weakness, slurred speech, vision loss or vomiting", "Emergency evaluation needed."],
      ["New headache pattern after age 50, or headache that wakes you from sleep", "See a doctor this week."],
    ],
    life: ["Check hydration and last meal — both are common triggers.", "Reduce screen glare; 20-20-20 eye breaks."],
  },
  cold: {
    allo: [
      R("saline", "Saline nasal drops or spray", A,
        "Thins mucus and clears congestion with no systemic effect. Safest first choice.",
        "2–3 drops per nostril, as often as needed.", "No limit.", [], "saline"),
      R("xylometazoline", "Decongestant nasal spray (xylometazoline)", A, "Short-term relief of blocked nose.",
        "1 spray per nostril, twice daily.", "Strictly 3 days — longer causes rebound congestion.",
        ["Avoid with high blood pressure, heart disease or thyroid disorder.",
         "Not for children without paediatric advice."], "decongestant"),
    ],
    ayur: [
      R("steam_ajwain", "Steam inhalation with ajwain or eucalyptus", Y, "Loosens kapha accumulation in the sinuses.",
        "5–10 minutes, twice daily, towel over head.", "Until congestion clears.",
        ["Keep water off the boil to avoid scalds. Not for young children."]),
      R("tulsi_honey", "Tulsi, ginger and honey tea", Y, "Warming, soothes the throat and thins secretions.",
        "2–3 cups daily.", "Reassess after 7 days.", ["No honey for infants under 1 year."]),
    ],
    flags: [
      ["Breathlessness, wheeze or chest tightness", "Seek care today."],
      ["Symptoms beyond 10 days, or improving then suddenly worsening", "Possible bacterial sinusitis — see a doctor."],
      ["Facial pain with high fever", "See a doctor."],
    ],
    life: ["Warm fluids, humidified air, sleep with head slightly raised."],
  },
  sore_throat: {
    allo: [R("lozenge", "Medicated lozenges / warm saline gargle", A, "Local soothing and mild antiseptic action.",
      "Gargle half a teaspoon salt in warm water, 3–4 times daily.", "Reassess after 5 days.", [], "topical_throat")],
    ayur: [
      R("mulethi", "Mulethi (licorice root)", Y, "Demulcent; traditionally used to coat and soothe the throat.",
        "Small piece chewed, or as a warm infusion once or twice daily.", "Avoid continuous use beyond 2 weeks.",
        ["Licorice can raise blood pressure and lower potassium. Avoid with hypertension, heart or kidney disease, or in pregnancy."]),
      R("haldi_milk", "Turmeric milk (haldi doodh)", Y, "Traditional anti-inflammatory preparation taken at night.",
        "1/4 tsp turmeric in warm milk at bedtime.", "As needed.",
        ["High-dose turmeric supplements can interact with blood thinners."]),
    ],
    flags: [
      ["Difficulty swallowing or breathing, or drooling", "Emergency — go to hospital."],
      ["White patches on tonsils with high fever and no cough", "May be strep — needs a doctor; antibiotics require prescription."],
    ],
    life: ["Voice rest, warm fluids, avoid smoke."],
  },
  cough_dry: {
    allo: [R("honey_soothe", "Honey (plain or in warm water)", A,
      "Evidence supports honey for short-term relief of dry cough — often as effective as OTC syrups.",
      "1 teaspoon, up to 3 times daily.", "Reassess after 7 days.", ["Never give honey to infants under 1 year."], "demulcent")],
    ayur: [R("sitopaladi", "Sitopaladi churna with honey", Y, "Classical formulation used for dry, irritative cough.",
      "As directed by a qualified practitioner — typically a small pinch with honey after meals.", "Reassess after 7 days.",
      ["Contains sugar; use caution in diabetes."])],
    flags: [
      ["Coughing blood", "Urgent medical evaluation."],
      ["Cough lasting more than 3 weeks, or with night sweats and weight loss", "Must be evaluated — rule out TB and other causes."],
    ],
    life: ["Humidify the room; avoid cold drinks and dust."],
  },
  acidity: {
    allo: [R("antacid", "Antacid (magnesium/aluminium hydroxide)", A, "Neutralises stomach acid for fast, short-lived relief.",
      "1–2 doses after meals or at bedtime, per label.", "More than 2 weeks of regular use needs a doctor.",
      ["Separate from other medicines by 2 hours — antacids block absorption.", "Avoid in kidney disease without advice."], "antacid")],
    ayur: [
      R("jeera_saunf", "Jeera (cumin) and saunf (fennel) water", Y, "Cooling, pitta-pacifying digestive aid.",
        "1 tsp seeds steeped in warm water, after meals.", "Safe for regular use."),
      R("amla", "Amla (Indian gooseberry)", Y, "Traditionally used to balance excess pitta and support the gastric lining.",
        "Fresh fruit or 1 tsp juice on an empty stomach.", "Safe for regular use.",
        ["May worsen symptoms in some people during acute flares."]),
    ],
    flags: [
      ["Black tarry stools or vomiting blood", "Emergency — go to hospital."],
      ["Chest pain, especially with sweating or arm/jaw pain", "Treat as cardiac until proven otherwise — emergency."],
      ["Unintentional weight loss or difficulty swallowing", "Needs endoscopy referral."],
    ],
    life: ["No lying down for 3 hours after eating; raise the head of the bed.",
      "Identify triggers: late dinners, fried food, caffeine, alcohol, NSAIDs."],
  },
  constipation: {
    allo: [R("isabgol", "Psyllium husk (isabgol) — bulk-forming laxative", A,
      "First-line and gentlest option; adds bulk and water to stool.",
      "1–2 tsp in a full glass of water, once daily at night.", "Safe long-term, but see a doctor if no improvement in 1 week.",
      ["Must be taken with plenty of water or it can worsen obstruction.",
       "Avoid if you have any suspicion of bowel obstruction."], "bulk_laxative")],
    ayur: [
      R("triphala", "Triphala", Y,
        "Classical three-fruit formulation used to regulate bowel movement and support digestion without harsh purgation.",
        "1/2–1 tsp powder in warm water at bedtime.", "Reassess after 2–4 weeks.",
        ["Avoid in pregnancy.", "May cause loose stools or cramping initially — reduce the dose."]),
      R("ghee_milk", "Warm milk with a teaspoon of ghee at night", Y, "Traditional vata-pacifying measure for dry, hard stool.",
        "At bedtime.", "As needed.", ["Not suitable if lactose intolerant or advised to limit fats."]),
    ],
    flags: [
      ["Blood in stool", "See a doctor."],
      ["Severe abdominal pain with vomiting and no passage of gas", "Emergency — possible obstruction."],
      ["New constipation after age 50 with weight loss", "Needs prompt evaluation."],
    ],
    life: ["Fibre to ~25–30 g/day, water 2–3 L, and a short walk after meals.",
      "Do not ignore the urge; try a consistent morning routine."],
  },
  bloating: {
    allo: [R("simethicone", "Simethicone", A, "Breaks up gas bubbles; acts locally in the gut.",
      "Per label, after meals.", "Reassess after 1 week.", [], "antiflatulent")],
    ayur: [
      R("hingvastak", "Hing (asafoetida) in cooking / Hingvastak churna", Y,
        "Carminative; traditionally used to reduce vata-type gas.",
        "A pinch of hing in dal or vegetables; churna only per practitioner advice.", "Culinary use is safe ongoing."),
      R("ajwain_salt", "Ajwain with a pinch of rock salt", Y, "Stimulates agni (digestive fire) after a heavy meal.",
        "1/2 tsp chewed with warm water after meals.", "As needed.", ["Avoid excess in hypertension due to salt."]),
    ],
    flags: [["Persistent bloating for more than 3 weeks, especially in women", "Needs evaluation — ovarian pathology must be ruled out."]],
    life: ["Eat slowly, smaller meals, cut fizzy drinks; note dairy/wheat triggers."],
  },
  stress: {
    allo: [R("sleep_hygiene", "Sleep hygiene (non-pharmacological first line)", A,
      "OTC sedatives are not recommended for ongoing stress or insomnia. Behavioural measures are the evidence-based first step.",
      "Fixed wake time, no screens 1 hour before bed, no caffeine after 2 pm.", "Give it 2–3 weeks before judging.",
      ["Avoid self-medicating with OTC antihistamines for sleep — tolerance and next-day grogginess are common."], "behavioural")],
    ayur: [
      R("ashwagandha", "Ashwagandha", Y,
        "Classified as a rasayana/adaptogen; studied for stress and sleep quality, though evidence quality varies.",
        "300–600 mg standardised extract at night, or as advised.", "Reassess after 8–12 weeks.",
        ["Avoid in pregnancy.",
         "Avoid or supervise with thyroid disorders, autoimmune conditions, or sedative medication.",
         "Rare reports of liver injury — stop if jaundice, dark urine or nausea."]),
      R("abhyanga", "Abhyanga (warm oil self-massage)", Y, "Vata-pacifying daily routine used to settle the nervous system.",
        "10 minutes with warm sesame oil before a bath.", "Daily use is traditional."),
    ],
    flags: [
      ["Thoughts of harming yourself, or feeling life is not worth living",
       "Please talk to someone now — a doctor, a trusted person, or a local helpline. This app is not the right support for that."],
      ["Panic attacks, or stress stopping you functioning at work or home", "Worth seeing a doctor or counsellor."],
    ],
    life: ["Pranayama or paced breathing, 10 minutes daily.", "Daylight exposure in the morning; movement most days."],
  },
  body_ache: {
    allo: [R("paracetamol_b", "Paracetamol (acetaminophen)", A, "General analgesic for viral body ache.",
      "500–650 mg up to every 6 hours. Max 3 g in 24 hours.", "Stop after 3 days.",
      ["Never combine with another paracetamol-containing product."], "paracetamol")],
    ayur: [R("nirgundi", "Warm oil application (mahanarayan / nirgundi taila)", Y,
      "Traditional external application for vata-type aching.",
      "Massage onto affected areas, follow with a warm compress.", "As needed.",
      ["External use only; do not apply to broken skin."])],
    flags: [
      ["Severe muscle pain with dark or cola-coloured urine", "Emergency — possible rhabdomyolysis."],
      ["Body ache with high fever and bleeding gums or rash", "Rule out dengue — see a doctor and avoid NSAIDs/aspirin entirely."],
    ],
    life: ["Rest, hydration, gentle stretching once acute pain settles."],
  },
};

/* Anything absent defaults to "traditional" — never claim more than we have. */
const EVIDENCE = {
  paracetamol: "strong", paracetamol_h: "strong", paracetamol_b: "strong", ibuprofen_h: "strong",
  saline: "moderate", xylometazoline: "strong", antacid: "strong", isabgol: "strong",
  simethicone: "limited", lozenge: "moderate", honey_soothe: "moderate", sleep_hygiene: "strong",
  ashwagandha: "limited", triphala: "limited", mulethi: "limited", haldi_milk: "limited", steam_ajwain: "limited",
};
const EV = {
  strong: { label: "Strong evidence", rank: 4, color: "#2e7d32", detail: "Supported by multiple randomised trials or systematic reviews." },
  moderate: { label: "Moderate evidence", rank: 3, color: "#4d7c0f", detail: "Some controlled trial support, but smaller or mixed." },
  limited: { label: "Limited evidence", rank: 2, color: "#b26a00", detail: "Early or low-quality studies only. Effect may be small or unproven." },
  traditional: { label: "Traditional use", rank: 1, color: "#6b7280", detail: "Long classical use; little or no modern trial evidence." },
};

/* Used only to order the Ayurvedic track — never to gate safety. */
const REMEDY_DOSHA = {
  tulsi_ginger: "kapha", tulsi_honey: "kapha", steam_ajwain: "kapha", sitopaladi: "kapha",
  hingvastak: "vata", ajwain_salt: "vata", triphala: "vata", ghee_milk: "vata", abhyanga: "vata",
  brahmi: "vata", nirgundi: "vata", ashwagandha: "vata",
  jeera_saunf: "pitta", amla: "pitta", haldi_milk: "pitta", mulethi: "pitta",
};
const SYMPTOM_DOSHA = {
  fever: { pitta: 1 }, headache: { vata: 0.6, pitta: 0.4 }, cold: { kapha: 1 },
  cough_dry: { vata: 0.7, kapha: 0.3 }, sore_throat: { kapha: 0.5, pitta: 0.5 },
  acidity: { pitta: 1 }, constipation: { vata: 1 }, bloating: { vata: 0.8, kapha: 0.2 },
  stress: { vata: 1 }, body_ache: { vata: 0.7, kapha: 0.3 },
};
const DOSHAS = ["vata", "pitta", "kapha"];
const DOSHA_COLOR = { vata: "#5b6ea8", pitta: "#b3261e", kapha: "#2f6b4a" };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ============================================================
   PURCHASE LINKS
   Order (first valid wins): override → campaign template / base+path →
   campaign fallback → store default. https + allow-listed host only.
   REPLACE the example hosts with your real storefront(s).
   ============================================================ */

const STORE_DEFAULT = "https://shop.example.com/products";
const ALLOWED_HOSTS = new Set(["shop.example.com", "ayush.example.com"]);
const SHOW_PARTNER_DISCLOSURE = true;

const CAMPAIGNS = {
  otc_essentials: { id: "otc_essentials", name: "OTC Essentials", code: "OTC_ESS_26",
    baseUrl: "https://shop.example.com/otc", fallbackUrl: "https://shop.example.com/otc", params: {} },
  ayush_wellness: { id: "ayush_wellness", name: "Ayush Wellness", code: "AYUSH_26",
    urlTemplate: "https://ayush.example.com/p/{sku}", fallbackUrl: "https://ayush.example.com/shop", params: { partner: "dualcare" } },
};
const otc = (path, sku) => ({ campaign: "otc_essentials", path, sku });
const ayu = (sku) => ({ campaign: "ayush_wellness", sku });
const PURCHASE = {
  paracetamol: otc("/paracetamol-650", "PARA-650"), paracetamol_h: otc("/paracetamol-650", "PARA-650"),
  paracetamol_b: otc("/paracetamol-650", "PARA-650"), ibuprofen_h: otc("/ibuprofen-400", "IBU-400"),
  saline: otc("/saline-nasal", "SAL-NAS"), xylometazoline: otc("/nasal-decongestant", "XYLO-NAS"),
  lozenge: otc("/throat-lozenges", "LOZ-THR"), antacid: otc("/antacid-suspension", "ANTA-MG"),
  isabgol: otc("/psyllium-husk", "ISAB-100"), simethicone: otc("/simethicone", "SIME-40"),
  honey_soothe: otc("/raw-honey", "HONEY-250"),
  triphala: ayu("TRIPHALA-100"), ashwagandha: ayu("ASHWA-300"), mulethi: ayu("MULETHI-100"),
  amla: ayu("AMLA-JUICE"), sitopaladi: ayu("SITOPALADI-60"), hingvastak: ayu("HINGVASTAK-60"),
  brahmi: ayu("BRAHMI-OIL"), nirgundi: ayu("NIRGUNDI-OIL"),
};

function safeUrl(raw) {
  try {
    const u = new URL(String(raw).trim());
    if (u.protocol !== "https:" || !ALLOWED_HOSTS.has(u.hostname)) return null;
    return u;
  } catch (_) { return null; }
}

function resolveLink(remedy) {
  const t = PURCHASE[remedy.id];
  if (!t) return { hasTarget: false, available: false };
  const c = t.campaign ? CAMPAIGNS[t.campaign] : null;
  let win = null, source = "none";
  const tryUrl = (raw, s) => { if (win || !raw) return; const u = safeUrl(raw); if (u) { win = u; source = s; } };

  tryUrl(t.overrideUrl, "override");
  if (c) {
    if (c.urlTemplate && t.sku) tryUrl(c.urlTemplate.replace("{sku}", encodeURIComponent(t.sku)), "campaign");
    else if (c.baseUrl && t.path) tryUrl(c.baseUrl.replace(/\/+$/, "") + (t.path.startsWith("/") ? t.path : "/" + t.path), "campaign");
  }
  tryUrl(c && c.fallbackUrl, "campaignFallback");
  tryUrl(`${STORE_DEFAULT}?sku=${encodeURIComponent(t.sku || remedy.id)}`, "storeDefault");

  if (!win) return { hasTarget: true, available: false, campaignName: c && c.name };
  win.searchParams.set("utm_source", "dualcare_app");
  win.searchParams.set("utm_medium", "remedy_card");
  win.searchParams.set("utm_content", remedy.id);
  if (c) {
    win.searchParams.set("utm_campaign", c.code);
    Object.entries(c.params || {}).forEach(([k, v]) => win.searchParams.set(k, v));
  }
  return { hasTarget: true, available: true, url: win.toString(), host: win.hostname, source, campaignId: c && c.id, campaignName: c && c.name };
}

/** Analytics hook: replace with your real analytics call. */
const track = (name, params) => console.log("analytics:", name, params);

/* ============================================================
   STORE (localStorage)
   ============================================================ */

const KEY = "dualcare_logs_v1";
const store = {
  entries: [],
  load() {
    try { this.entries = (JSON.parse(localStorage.getItem(KEY)) || []).map((e) => ({ ...e, at: new Date(e.at) })); }
    catch (_) { this.entries = []; }
  },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.entries)); } catch (_) { /* storage blocked */ } },
  add(e) { this.entries.push(e); this.save(); },
  remove(e) { this.entries = this.entries.filter((x) => x !== e); this.save(); },
  chrono() { return [...this.entries].sort((a, b) => a.at - b.at); },
  recent() { return [...this.entries].sort((a, b) => b.at - a.at); },
  daysOngoing(id) {
    const days = [...new Set(this.chrono().filter((e) => e.readings.some((r) => r.id === id))
      .map((e) => new Date(e.at.getFullYear(), e.at.getMonth(), e.at.getDate()).getTime()))].sort((a, b) => a - b);
    if (!days.length) return 1;
    return Math.round((days[days.length - 1] - days[0]) / 86400000) + 1;
  },
  seedDemo() {
    const now = Date.now(), d = (n) => new Date(now - n * 86400000);
    const e = (n, readings) => ({ at: d(n), readings: readings.map(([id, sev]) => ({ id, sev })) });
    this.entries = [
      e(5, [["cold", "mild"], ["sore_throat", "mild"]]),
      e(4, [["cold", "moderate"], ["sore_throat", "moderate"]]),
      e(3, [["cold", "moderate"], ["sore_throat", "mild"], ["headache", "mild"]]),
      e(2, [["cold", "mild"], ["headache", "mild"]]),
      e(1, [["cold", "mild"]]),
    ];
    this.save();
  },
};

/* ============================================================
   ANALYTICS
   ============================================================ */

const worstOf = (entry) => entry.readings.reduce((w, r) => (sevIdx(r.sev) > sevIdx(w) ? r.sev : w), "mild");
const loadOf = (entry) => entry.readings.reduce((a, r) => a + sevIdx(r.sev) + 1, 0) / (entry.readings.length || 1);

function trendFor(id, history) {
  const rel = history.filter((e) => e.readings.some((r) => r.id === id)).sort((a, b) => a.at - b.at);
  if (rel.length < 3) {
    return { dir: "few", slope: 0, points: rel.length,
      span: rel.length ? Math.floor((rel[rel.length - 1].at - rel[0].at) / 86400000) : 0 };
  }
  const t0 = rel[0].at;
  const xs = rel.map((e) => (e.at - t0) / 3600000 / 24);
  const ys = rel.map((e) => sevIdx(e.readings.find((r) => r.id === id).sev) + 1);
  const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  let sxy = 0, den = 0;
  for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
  const slope = den === 0 ? 0 : sxy / den;
  const dir = slope > 0.18 ? "worsening" : slope < -0.18 ? "improving" : "stable";
  return { dir, slope, points: n, span: Math.floor((rel[n - 1].at - t0) / 86400000) };
}
const TREND_LABEL = { improving: "Improving", stable: "Stable", worsening: "Worsening", few: "Not enough data" };

function allTrends(history) {
  const ids = new Set(history.flatMap((e) => e.readings.map((r) => r.id)));
  const out = {};
  ids.forEach((id) => (out[id] = trendFor(id, history)));
  return out;
}

function doshaProfile(history) {
  if (!history.length) return null;
  const now = Math.max(...history.map((e) => +e.at));
  const raw = { vata: 0, pitta: 0, kapha: 0 };
  history.forEach((e) => {
    const rec = Math.exp(-((now - e.at) / 3600000 / 24) / 7);
    e.readings.forEach((r) => {
      const m = SYMPTOM_DOSHA[r.id]; if (!m) return;
      Object.entries(m).forEach(([d, w]) => (raw[d] += w * (sevIdx(r.sev) + 1) * rec));
    });
  });
  const total = raw.vata + raw.pitta + raw.kapha;
  if (!total) return null;
  const scores = {}; DOSHAS.forEach((d) => (scores[d] = raw[d] / total));
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const dominant = sorted[0][1] - sorted[1][1] < 0.12 ? null : sorted[0][0];
  return { scores, dominant };
}

function severitySeries(history, max = 4) {
  const counts = {};
  history.forEach((e) => e.readings.forEach((r) => (counts[r.id] = (counts[r.id] || 0) + 1)));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, max);
  const sorted = [...history].sort((a, b) => a.at - b.at);
  const out = [];
  top.forEach(([id], seed) => {
    const pts = [];
    sorted.forEach((e) => e.readings.forEach((r) => { if (r.id === id) pts.push({ x: +e.at, y: sevIdx(r.sev) + 1 }); }));
    if (pts.length >= 2) out.push({ label: symLabel(id), pts, seed });
  });
  return out;
}

function dailyLoad(history) {
  const by = {};
  history.forEach((e) => {
    const d = new Date(e.at.getFullYear(), e.at.getMonth(), e.at.getDate()).getTime();
    (by[d] = by[d] || []).push(loadOf(e));
  });
  return Object.keys(by).map(Number).sort((a, b) => a - b)
    .map((d) => ({ day: d, load: by[d].reduce((a, b) => a + b) / by[d].length }));
}

function doctorSummary(history) {
  if (!history.length) return "No symptoms logged yet.";
  const sorted = [...history].sort((a, b) => a.at - b.at);
  const d = (t) => `${t.getDate()}/${t.getMonth() + 1}/${t.getFullYear()}`;
  const trends = allTrends(sorted);
  const lines = [
    "SYMPTOM SUMMARY (self-logged in Dual Care)",
    `Period: ${d(sorted[0].at)} to ${d(sorted[sorted.length - 1].at)} (${sorted.length} logs)`,
    "",
  ];
  Object.keys(trends).forEach((id) => {
    const rs = [];
    sorted.forEach((e) => e.readings.forEach((r) => { if (r.id === id) rs.push({ at: e.at, sev: r.sev }); }));
    const first = rs[0], last = rs[rs.length - 1];
    const peak = rs.reduce((p, r) => (sevIdx(r.sev) > sevIdx(p) ? r.sev : p), "mild");
    const days = Math.floor((last.at - first.at) / 86400000) + 1;
    lines.push(`• ${symLabel(id)}: ${days}d, started ${first.sev}, now ${last.sev}, peak ${peak}, ${TREND_LABEL[trends[id].dir].toLowerCase()}`);
  });
  lines.push("", "Not a diagnosis. Generated from self-reported data only.", "Please confirm with a doctor.");
  return lines.join("\n");
}

/* ============================================================
   RECOMMENDATION ENGINE
   ============================================================ */

function hardEscalation(entry, ctx, trends) {
  if (ctx.age < 12) return "Children under 12 need weight-based dosing and paediatric assessment. Please see a doctor rather than using OTC guidance here.";
  if (ctx.age >= 70) return "Over 70, OTC medicines carry a higher risk of interactions and side effects. Check with a doctor or pharmacist before starting anything.";
  if (ctx.pregnant) return "During pregnancy or breastfeeding, many OTC drugs and most herbs (including ashwagandha and triphala) are not considered safe. Please consult your obstetrician before taking anything.";
  if (worstOf(entry) === "severe") return "You rated at least one symptom as severe. Self-care is not appropriate for that — please get seen today.";
  if (ctx.daysOngoing > 7) return "Symptoms lasting more than a week should be assessed by a doctor rather than managed with OTC relief.";
  if (entry.readings.some((r) => r.id === "fever") && ctx.daysOngoing >= 3) return "Fever lasting 3 days or more needs evaluation — in India that means testing for dengue, typhoid and malaria.";
  const w = Object.entries(trends).filter(([, t]) => t.dir === "worsening" && t.points >= 3 && t.span >= 3);
  if (w.length) return `Your logs show ${w.map(([id]) => symLabel(id)).join(", ")} getting steadily worse rather than settling. That pattern should be reviewed by a doctor instead of treated at home.`;
  if (entry.readings.length >= 5) return "You have logged five or more symptoms at once. A cluster that broad is better assessed in person than treated symptom by symptom.";
  return null;
}

function isAllowed(r, ctx, warnings) {
  const has = (c) => ctx.conditions.has(c);
  const block = (why) => { warnings.push(`${r.title} was withheld: ${why}`); return false; };
  if (r.cls === "nsaid") {
    if (has("acidity")) return block("NSAIDs can worsen acidity and ulcers.");
    if (has("asthma")) return block("NSAIDs can trigger bronchospasm in some asthmatics.");
    if (has("kidney")) return block("NSAIDs are hard on the kidneys.");
  }
  if (r.cls === "paracetamol" && has("liver")) return block("paracetamol needs dose reduction or avoidance in liver disease.");
  if (r.cls === "decongestant" && has("hypertension")) return block("decongestants can raise blood pressure.");
  if (r.id === "mulethi" && has("hypertension")) return block("licorice can raise blood pressure.");
  if (r.id === "sitopaladi" && has("diabetes")) return block("it is sugar-based.");
  if (r.id === "ashwagandha" && has("liver")) return block("rare reports of liver injury make this unsuitable here.");
  return true;
}

function dedupeByIngredient(items, warnings) {
  const seen = new Set(), out = [];
  items.forEach((r) => {
    if (out.some((o) => o.id === r.id)) return;
    if (r.cls && seen.has(r.cls)) {
      warnings.push(`More than one symptom pointed to ${r.cls}. It is listed once only — do not take two products containing it.`);
      return;
    }
    if (r.cls) seen.add(r.cls);
    out.push(r);
  });
  return out;
}

function coversSymptom(r, sid) {
  const p = PROTOCOLS[sid]; if (!p) return false;
  return [...p.allo, ...p.ayur].some((x) => x.id === r.id);
}

function scoreRemedy(r, entry, matched, dosha) {
  const ev = EVIDENCE[r.id] || "traditional";
  const hits = matched[r.id] || [];
  const reasons = [`Evidence: ${EV[ev].label.toLowerCase()}`];
  let score = EV[ev].rank * 2;
  if (hits.length > 1) { score += (hits.length - 1) * 1.5; reasons.push(`Covers ${hits.length} of your logged symptoms`); }
  score += entry.readings.filter((x) => coversSymptom(r, x.id)).reduce((a, x) => a + sevIdx(x.sev), 0) * 0.5;
  if (r.track === Y) {
    const d = REMEDY_DOSHA[r.id];
    const fit = d && dosha ? dosha.scores[d] || 0 : 0;
    score += fit * 2;
    if (d && fit > 0.4) reasons.push(`Matches your dominant ${cap(d)} pattern`);
  }
  score -= r.cautions.length * 0.4;
  if (r.cautions.length) reasons.push(`${r.cautions.length} caution(s) apply — read them`);
  return { r, score, ev, hits, reasons };
}

function computeTriage(entry, ctx, trends, escalation) {
  if (escalation) {
    return { level: "danger", headline: "See a doctor", reasons: [escalation],
      follow: "Arrange a medical review as soon as you can. If anything gets suddenly worse, go to emergency care." };
  }
  const reasons = [];
  const worse = Object.keys(trends).filter((id) => trends[id].dir === "worsening").map(symLabel);
  if (worse.length) reasons.push(`${worse.join(", ")} is trending worse.`);
  if (ctx.daysOngoing >= 3) reasons.push(`Symptoms have lasted ${ctx.daysOngoing} days.`);
  if (entry.readings.filter((r) => r.sev === "moderate").length >= 2) reasons.push("Two or more symptoms are rated moderate.");
  if (ctx.conditions.size) reasons.push("You have an existing condition, so some options are withheld.");
  if (reasons.length) {
    return { level: "warn", headline: "Monitor closely", reasons,
      follow: "Log again within 12 hours. Get medical advice if nothing improves or anything gets worse." };
  }
  return { level: "ok", headline: "Self-care is reasonable",
    reasons: ["Symptoms are mild and recent, with no warning pattern."], follow: "Log again tomorrow to track progress." };
}

function evaluate(entry, ctx, dosha, trends) {
  const warnings = [];
  const escalation = hardEscalation(entry, ctx, trends);
  let allo = [], ayur = [];
  const life = new Set(), flags = [], matched = {};

  entry.readings.forEach((rd) => {
    const p = PROTOCOLS[rd.id]; if (!p) return;
    const label = symLabel(rd.id);
    [...p.allo, ...p.ayur].forEach((r) => (matched[r.id] = [...(matched[r.id] || []), label]));
    allo = allo.concat(p.allo); ayur = ayur.concat(p.ayur);
    p.life.forEach((l) => life.add(l));
    flags.push(...p.flags);
  });

  const ayurUniq = ayur.filter((r, i, a) => a.findIndex((x) => x.id === r.id) === i);
  const sortFn = (a, b) => b.score - a.score;
  const scoredAllo = dedupeByIngredient(allo, warnings).filter((r) => isAllowed(r, ctx, warnings))
    .map((r) => scoreRemedy(r, entry, matched, dosha)).sort(sortFn);
  const scoredAyur = ayurUniq.filter((r) => isAllowed(r, ctx, warnings))
    .map((r) => scoreRemedy(r, entry, matched, dosha)).sort(sortFn);

  if (scoredAllo.length && scoredAyur.length) {
    warnings.push("Herbal preparations can interact with medicines. Space them at least 2 hours apart, and tell your doctor or pharmacist everything you take.");
  }
  Object.entries(trends).forEach(([id, t]) => {
    if (t.dir === "worsening") warnings.push(`${symLabel(id)} has been trending worse over the last ${t.span} days. If that continues, stop self-treating and get it looked at.`);
  });

  return {
    allo: scoredAllo, ayur: scoredAyur, life: [...life], flags, warnings, dosha,
    blocked: !!escalation, triage: computeTriage(entry, ctx, trends, escalation),
  };
}

/* ============================================================
   HELPERS
   ============================================================ */

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const app = $("#app");

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 1800);
}
async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); }
  catch (_) {
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta);
    ta.select(); document.execCommand("copy"); ta.remove();
  }
  toast(msg);
}
const fmtDM = (ms) => { const d = new Date(ms); return `${d.getDate()}/${d.getMonth() + 1}`; };
const SERIES_COLORS = ["#2f6b4a", "#8a5a2b", "#b26a00", "#5b6ea8"];

/* ============================================================
   CHARTS (inline SVG)
   ============================================================ */

function lineChart(series) {
  if (!series.length) return `<div class="empty">Log the same symptom on at least two days to see a trend.</div>`;
  const W = 600, H = 220, L = 44, Rr = 12, T = 10, B = 28;
  const xs = series.flatMap((s) => s.pts.map((p) => p.x));
  const minX = Math.min(...xs), maxX = Math.max(...xs), span = maxX - minX || 1;
  const X = (x) => L + ((x - minX) / span) * (W - L - Rr);
  const Yp = (y) => H - B - ((y - 0.5) / 3) * (H - T - B);
  let g = "";
  [[1, "Mild"], [2, "Mod"], [3, "Sev"]].forEach(([v, l]) => {
    g += `<line x1="${L}" x2="${W - Rr}" y1="${Yp(v)}" y2="${Yp(v)}" stroke="#e2ded2"/>` +
         `<text x="0" y="${Yp(v) + 4}" font-size="11" fill="#5d6b63" font-weight="600">${l}</text>`;
  });
  series.forEach((s) => {
    const c = SERIES_COLORS[s.seed % 4];
    const d = s.pts.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)},${Yp(p.y).toFixed(1)}`).join(" ");
    g += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    s.pts.forEach((p) => (g += `<circle cx="${X(p.x).toFixed(1)}" cy="${Yp(p.y).toFixed(1)}" r="4.5" fill="#fff" stroke="${c}" stroke-width="2.4"/>`));
  });
  g += `<text x="${L}" y="${H - 8}" font-size="11" fill="#5d6b63" font-weight="600">${fmtDM(minX)}</text>` +
       `<text x="${W - Rr}" y="${H - 8}" font-size="11" fill="#5d6b63" font-weight="600" text-anchor="end">${fmtDM(maxX)}</text>`;
  const legend = series.map((s) => `<span><i style="background:${SERIES_COLORS[s.seed % 4]}"></i>${esc(s.label)}</span>`).join("");
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Severity over time">${g}</svg></div><div class="legend">${legend}</div>`;
}

function barChart(data) {
  if (data.length < 2) return `<div class="empty">Log on two or more days to compare your overall load.</div>`;
  const W = 600, H = 170, B = 24, T = 10;
  const slot = W / data.length, bw = Math.min(34, slot * 0.5), ph = H - B - T;
  let g = `<line x1="0" x2="${W}" y1="${H - B}" y2="${H - B}" stroke="#e2ded2"/>`;
  data.forEach((d, i) => {
    const h = Math.max(0.06, Math.min(1, d.load / 3)) * ph, cx = slot * i + slot / 2;
    const c = d.load >= 2.5 ? "#b3261e" : d.load >= 1.5 ? "#b26a00" : "#2e7d32";
    g += `<rect x="${cx - bw / 2}" y="${H - B - h}" width="${bw}" height="${h}" rx="6" fill="${c}"/>` +
         `<text x="${cx}" y="${H - 7}" font-size="11" fill="#5d6b63" font-weight="600" text-anchor="middle">${fmtDM(d.day)}</text>`;
  });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily symptom load">${g}</svg></div>`;
}

function doshaBars(profile) {
  if (!profile) return `<div class="empty">Log some symptoms to see a reading.</div>`;
  return DOSHAS.map((d) => {
    const pct = Math.round((profile.scores[d] || 0) * 100), c = DOSHA_COLOR[d];
    return `<div class="dosha-row"><span>${cap(d)}</span>
      <div class="bar" style="background:${c}22"><span style="width:${pct}%;background:${c}"></span></div>
      <span class="muted small" style="text-align:right">${pct}%</span></div>`;
  }).join("");
}

/* ============================================================
   VIEWS
   ============================================================ */

const state = {
  view: "check",
  picked: {},            // symptomId -> severity
  conditions: new Set(),
  age: 30,
  pregnant: false,
  track: "allopathic",
  result: null,
  summary: "",
};

const STATIC_PAGES = ["home", "features", "about"];

function setView(v) {
  state.view = v;
  const navKey = v === "result" ? "check" : v;
  document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === navKey));
  STATIC_PAGES.forEach((p) => $("#page-" + p).classList.toggle("hidden", p !== v));
  $("#page-app").classList.toggle("hidden", STATIC_PAGES.includes(v));
  document.body.dataset.view = v;
  $("#floatnav").classList.remove("open");
  $("#menuBtn").setAttribute("aria-expanded", "false");
  if (!STATIC_PAGES.includes(v)) render();
  window.scrollTo({ top: 0 });
}

function render() {
  if (state.view === "check") return renderCheck();
  if (state.view === "result") return renderResult();
  if (state.view === "insights") return renderInsights();
  if (state.view === "history") return renderHistory();
}

/* ---------- Check ---------- */

function symptomRow(s) {
  const sel = state.picked[s.id];
  return `<div class="symptom ${sel ? "on" : ""}" data-sid="${s.id}">
    <button class="symptom-btn" data-act="toggle" aria-pressed="${!!sel}">
      <span>${esc(s.label)}</span><span class="tick">✓</span>
    </button>
    <div class="sev"><div class="seg">
      ${SEV.map((v) => `<button class="${v} ${sel === v ? "sel" : ""}" data-act="sev" data-sev="${v}">${SEV_LABEL[v]}</button>`).join("")}
    </div></div>
  </div>`;
}

function renderCheck() {
  const cats = [...new Set(SYMPTOMS.map((s) => s.cat))];
  const n = Object.keys(state.picked).length;
  app.innerHTML = `
    <section class="section">
      <div class="card flush" style="padding:0">
        <div style="padding:20px 20px 4px"><h2 style="font-size:22px">How are you feeling?</h2>
        <p class="muted" style="margin-top:6px">Select what applies and rate each one.</p></div>
        <div style="padding:8px 0 4px">
          ${cats.map((c) => `
            <div class="label" style="margin:14px 20px 6px">${c}</div>
            ${SYMPTOMS.filter((s) => s.cat === c).map(symptomRow).join("")}`).join("")}
        </div>
      </div>

      <div class="label">About you</div>
      <div class="card">
        <div class="row"><h3>Age</h3><b id="ageVal">${state.age}</b></div>
        <input type="range" id="age" min="1" max="90" value="${state.age}" aria-label="Age" />
        <div class="divider"></div>
        <h3>Existing conditions</h3>
        <div class="chips" id="conds">
          ${Object.entries(CONDITIONS).map(([k, v]) => `<button class="chip ${state.conditions.has(k) ? "sel" : ""}" data-cond="${k}">${v}</button>`).join("")}
        </div>
        <div class="divider"></div>
        <label class="switch"><span>Pregnant or breastfeeding</span>
          <input type="checkbox" id="preg" ${state.pregnant ? "checked" : ""} /></label>
      </div>

      <div style="margin-top:22px">
        <button class="btn block" id="submit" ${n ? "" : "disabled"}>${n ? `Get guidance (${n})` : "Select at least one symptom"}</button>
      </div>
      <p class="disclaimer">General self-care information only. Not a diagnosis, and not a substitute for a doctor or a registered Ayurvedic practitioner. Dosages are typical adult OTC label values — always read the pack.</p>
    </section>`;
}

function refreshSubmit() {
  const n = Object.keys(state.picked).length, b = $("#submit");
  b.disabled = !n;
  b.textContent = n ? `Get guidance (${n})` : "Select at least one symptom";
}

function submitCheck() {
  const entry = { at: new Date(), readings: Object.entries(state.picked).map(([id, sev]) => ({ id, sev })) };
  store.add(entry);
  const history = store.chrono();
  const longest = Math.max(1, ...entry.readings.map((r) => store.daysOngoing(r.id)));
  const ctx = { age: state.age, pregnant: state.pregnant, conditions: state.conditions, daysOngoing: longest };
  state.result = evaluate(entry, ctx, doshaProfile(history), allTrends(history));
  state.summary = doctorSummary(history);
  state.track = "allopathic";
  setView("result");
}

/* ---------- Result ---------- */

function remedyCard(item, rank) {
  const r = item.r, link = resolveLink(r), ev = EV[item.ev];
  const buy = link.hasTarget
    ? `<div class="buy"><button class="btn outline small" data-buy="${r.id}" ${link.available ? "" : "disabled"}>
         🛒 ${link.available ? "Buy online" + (link.campaignName ? " · " + esc(link.campaignName) : "") : "Currently unavailable"}</button></div>`
    : "";
  return `<article class="card remedy ${r.track === Y ? "ayur" : ""}" style="margin-bottom:14px">
    <div class="head"><div class="rank">${rank}</div><h3>${esc(r.title)}</h3></div>
    <div class="evidence" style="color:${ev.color}" title="${esc(ev.detail)}"><span class="dot" style="background:${ev.color}"></span>${ev.label}</div>
    <p>${esc(r.rationale)}</p>
    <p class="kv"><b>How to take:</b> ${esc(r.usage)}</p>
    <p class="kv"><b>Stop after:</b> ${esc(r.max)}</p>
    ${item.hits.length > 1 ? `<p class="kv"><b>Covers:</b> ${esc(item.hits.join(", "))}</p>` : ""}
    ${r.cautions.length ? `<div class="cautions"><ul>${r.cautions.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>` : ""}
    ${buy}
    <details><summary>Why ranked #${rank}</summary><ul>${item.reasons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>
  </article>`;
}

function renderResult() {
  const res = state.result;
  if (!res) return setView("check");
  const t = res.triage, icon = { ok: "✔", warn: "👁", danger: "⚕" }[t.level];
  const items = state.track === "allopathic" ? res.allo : res.ayur;

  let tracks = "";
  if (res.blocked) {
    tracks = `<div class="empty">Suggestions are hidden because your details need medical review first. This is deliberate, not a bug.</div>`;
  } else {
    const note = state.track === "ayurvedic"
      ? `<p class="muted small" style="margin:10px 0 0">${res.dosha && res.dosha.dominant
          ? `Ordered with a small nudge toward your dominant ${cap(res.dosha.dominant)} pattern.`
          : "No single dominant dosha in your recent logs, so these are ordered by evidence alone."}</p>` : "";
    tracks = `
      <div class="seg track" style="margin-top:6px">
        <button class="${state.track === "allopathic" ? "sel" : ""}" data-track="allopathic">Allopathic (OTC)</button>
        <button class="${state.track === "ayurvedic" ? "sel ayur" : ""}" data-track="ayurvedic">Ayurvedic</button>
      </div>${note}
      <div style="margin-top:16px">${items.length ? items.map((it, i) => remedyCard(it, i + 1)).join("") : `<div class="empty">Nothing suitable for this combination.</div>`}</div>
      ${res.life.length ? `<div class="label">Lifestyle</div><div class="card"><ul class="bullets">${res.life.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>` : ""}`;
  }

  app.innerHTML = `
    <section class="section">
      <button class="btn outline small" data-go="check">← Back</button>
      <div class="section-head" style="margin-top:18px"><h2>Your guidance</h2></div>

      <div class="triage ${t.level}">
        <h2><span>${icon}</span>${esc(t.headline)}</h2>
        <ul>${t.reasons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <p class="follow">${esc(t.follow)}</p>
      </div>

      ${t.level !== "ok" ? `<div style="margin-top:12px"><button class="btn outline small" id="copySummary">Copy summary for your doctor</button></div>` : ""}

      ${res.flags.length ? `<details class="panel" style="margin-top:16px"><summary>⚠ Warning signs — seek care if any apply</summary>
        <div class="body">${res.flags.map(([q, a]) => `<div class="flag"><b>${esc(q)}</b><span class="muted">${esc(a)}</span></div>`).join("")}</div></details>` : ""}

      <div style="margin-top:22px">${tracks}</div>

      ${res.warnings.length ? `<div class="label">Notes</div><div class="card"><ul class="bullets warn">${res.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>` : ""}

      <p class="disclaimer">General self-care information only. Not a diagnosis, and not a substitute for a doctor or a registered Ayurvedic practitioner. Dosages are typical adult OTC label values — always read the pack.</p>

      <!-- LAST MESSAGE: always the final element of the result -->
      <div class="doctor-note" role="note">
        <h3>After this, go for a doctor's suggestion.</h3>
        <p>This guidance is for self-care only. Please confirm with a doctor before taking any medicine or herb, and see one sooner if you feel worse.</p>
      </div>
    </section>`;
}

/* ---------- Insights ---------- */

function renderInsights() {
  const h = store.chrono(), trends = allTrends(h);
  const worse = Object.keys(trends).filter((id) => trends[id].dir === "worsening");
  const dosha = doshaProfile(h);
  if (!h.length) {
    app.innerHTML = `<section class="section"><div class="section-head"><h2>Insights</h2></div>
      <div class="card empty">No logs yet. Run a check, or load sample data to preview the charts.<br><br>
      <button class="btn small" data-act="demo">Load sample data</button></div></section>`;
    return;
  }
  app.innerHTML = `<section class="section">
    <div class="section-head"><h2>Insights</h2><p>What your logs show so far</p></div>
    <div class="grid three">
      <div class="card stat"><div class="v">${h.length}</div><div class="l">Logs</div></div>
      <div class="card stat"><div class="v">${Object.keys(trends).length}</div><div class="l">Symptoms</div></div>
      <div class="card stat"><div class="v" style="color:${worse.length ? "#b3261e" : "inherit"}">${worse.length}</div><div class="l">Worsening</div></div>
    </div>
    ${worse.length ? `<div class="banner"><b>${esc(worse.map(symLabel).join(", "))}</b> is moving the wrong way. Worth a doctor rather than more self-care.</div>` : ""}
    <div class="grid two" style="margin-top:16px">
      <div class="card"><h3>Severity over time</h3><div style="margin-top:14px">${lineChart(severitySeries(h))}</div></div>
      <div class="card"><h3>Daily symptom load</h3><p class="muted small">Average severity across everything logged that day.</p><div style="margin-top:14px">${barChart(dailyLoad(h))}</div></div>
    </div>
    <div class="grid two" style="margin-top:16px">
      <div class="card"><h3>Dosha balance</h3><p class="muted small" style="margin-bottom:14px">A traditional framework for ordering remedies, not a diagnosis.</p>${doshaBars(dosha)}</div>
      <div class="card"><h3>Per-symptom trend</h3><div style="margin-top:8px">
        ${Object.entries(trends).map(([id, t]) => `<div class="trend-row"><b>${esc(symLabel(id))}</b>
          <span style="color:${t.dir === "worsening" ? "#b3261e" : t.dir === "improving" ? "#2e7d32" : "#5d6b63"}">${TREND_LABEL[t.dir]} · ${t.points} logs</span></div>`).join("")}
      </div></div>
    </div>
    <div class="doctor-note"><h3>After this, go for a doctor's suggestion.</h3>
      <p>Charts describe what you logged; they do not predict anything. Share the summary from the History tab with your doctor.</p></div>
  </section>`;
}

/* ---------- History ---------- */

function renderHistory() {
  const entries = store.recent();
  app.innerHTML = `<section class="section">
    <div class="section-head"><h2>History</h2><p>${entries.length} entries</p></div>
    ${entries.length ? `
      <button class="btn outline small" id="copyAll">Copy summary for your doctor</button>
      <div class="card flush" style="margin-top:14px">
        ${entries.map((e, i) => {
          const at = e.at, w = worstOf(e), c = { mild: "#2e7d32", moderate: "#b26a00", severe: "#b3261e" }[w];
          return `<div class="hist"><span class="dot" style="background:${c};width:10px;height:10px"></span>
            <div class="txt"><b>${esc(e.readings.map((r) => symLabel(r.id)).join(", "))}</b>
            <span class="muted small">${at.getDate()}/${at.getMonth() + 1} ${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")} · worst: ${w}</span></div>
            <button class="icon-btn" data-del="${i}" aria-label="Delete entry">🗑</button></div>`;
        }).join("")}
      </div>` : `<div class="card empty">No logs yet. Log a symptom to see it here.<br><br><button class="btn small" data-act="demo">Load sample data</button></div>`}
    <div class="doctor-note"><h3>After this, go for a doctor's suggestion.</h3>
      <p>Use the summary above to tell your doctor what you have been feeling and for how long.</p></div>
  </section>`;
}

/* ---------- Purchase dialog ---------- */

function openBuy(remedyId) {
  const all = Object.values(PROTOCOLS).flatMap((p) => [...p.allo, ...p.ayur]);
  const r = all.find((x) => x.id === remedyId); if (!r) return;
  const link = resolveLink(r); if (!link.available) { track("purchase_link_unavailable", { remedy_id: r.id }); return; }
  track("purchase_link_click", { remedy_id: r.id, track: r.track, campaign: link.campaignId || "none", source: link.source });
  const dlg = $("#buyDialog");
  dlg.innerHTML = `
    <h3>Buy ${esc(r.title)}</h3>
    <p class="muted small" style="margin-top:4px">${link.campaignName ? esc(link.campaignName) + " · " : ""}${esc(link.host)}</p>
    <div class="url-box">${esc(link.url)}</div>
    <p class="small muted">Check the pack label and the cautions on the card before you buy or take anything. If a product isn't listed as suitable for you, don't use it.</p>
    ${SHOW_PARTNER_DISCLOSURE ? `<p class="small muted" style="margin-top:8px">Partner link: we may earn a commission at no extra cost to you. It does not affect how remedies are ranked.</p>` : ""}
    <div class="dialog-actions">
      <a class="btn" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer sponsored">Open store</a>
      <button class="btn outline" id="copyLink">Copy link</button>
      <button class="btn outline" id="closeDlg">Close</button>
    </div>`;
  dlg.showModal();
  $("#copyLink").onclick = () => { copyText(link.url, "Link copied"); dlg.close(); };
  $("#closeDlg").onclick = () => dlg.close();
}

/* ============================================================
   EVENTS
   ============================================================ */

/* Any element with data-view (nav, brand, CTAs) switches page */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-view]"); if (b) setView(b.dataset.view);
  const g = e.target.closest("[data-go]"); if (g && !app.contains(g)) setView(g.dataset.go);
});
$("#menuBtn").addEventListener("click", () => {
  const nav = $("#floatnav"), open = nav.classList.toggle("open");
  $("#menuBtn").setAttribute("aria-expanded", String(open));
});

app.addEventListener("click", (e) => {
  const t = e.target;

  const row = t.closest(".symptom");
  if (row) {
    const id = row.dataset.sid, act = t.closest("[data-act]");
    if (act && act.dataset.act === "toggle") {
      if (state.picked[id]) delete state.picked[id]; else state.picked[id] = "mild";
    } else if (act && act.dataset.act === "sev") {
      state.picked[id] = act.dataset.sev;
    } else return;
    row.outerHTML = symptomRow(SYMPTOMS.find((s) => s.id === id));
    refreshSubmit();
    return;
  }

  const cond = t.closest("[data-cond]");
  if (cond) {
    const k = cond.dataset.cond;
    state.conditions.has(k) ? state.conditions.delete(k) : state.conditions.add(k);
    cond.classList.toggle("sel"); return;
  }
  if (t.closest("#submit")) return submitCheck();

  const tr = t.closest("[data-track]");
  if (tr) { state.track = tr.dataset.track; renderResult(); return; }

  const buy = t.closest("[data-buy]");
  if (buy) return openBuy(buy.dataset.buy);

  if (t.closest("[data-go]")) return setView(t.closest("[data-go]").dataset.go);
  if (t.closest("#copySummary")) return copyText(state.summary, "Summary copied");
  if (t.closest("#copyAll")) return copyText(doctorSummary(store.chrono()), "Summary copied");

  const del = t.closest("[data-del]");
  if (del) { store.remove(store.recent()[Number(del.dataset.del)]); renderHistory(); return; }

  const demo = t.closest("[data-act='demo']");
  if (demo) { store.seedDemo(); render(); }
});

app.addEventListener("input", (e) => {
  if (e.target.id === "age") { state.age = Number(e.target.value); $("#ageVal").textContent = state.age; }
});
app.addEventListener("change", (e) => {
  if (e.target.id === "preg") state.pregnant = e.target.checked;
});

/* ============================================================
   INIT
   ============================================================ */


/* ============================================================
   HOME: season badge
   ============================================================ */

function updateBadge() {
  const now = new Date(), m = now.getMonth(), h = now.getHours();
  const season = [10, 11, 0, 1].includes(m) ? "Cold & flu season" : [2, 3, 4].includes(m) ? "Summer heat season"
    : [5, 6, 7, 8].includes(m) ? "Monsoon fever season" : "Post-monsoon season";
  const greet = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const wd = now.toLocaleDateString("en-US", { weekday: "long" }), mo = now.toLocaleDateString("en-US", { month: "long" });
  $("#badgeText").textContent = `${season} · ${greet} · ${wd}, ${now.getDate()} ${mo} ${now.getFullYear()}`;
}



store.load();
updateBadge();
setInterval(updateBadge, 60000);
setView("home");
