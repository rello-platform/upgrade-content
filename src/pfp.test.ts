import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  KELLY_D60,
  KELLY_DEMO,
  KELLY_W14,
  KELLY_K1848,
  KELLY_K1951,
  PFP_DEMO_COPY,
  PFP_FEATURES,
  PFP_HOME_COPY,
  PFP_LOCKED_FEATURE_SLUGS,
  PFP_LOCK_COPY,
  PFP_SETUP_COPY,
  PFP_SETUP_STEP_IDS,
  UPGRADE_CONTENT,
  refusedCopy,
  sourceForm,
  type SourcedText,
  type UpgradeContentEntry,
} from "./index.js";
import { D60_FEATURE_HOLES, deriveD60Text, type D60Kind } from "./pfp-d60-derive.js";

/**
 * X2 (PFP GATEWAY; MAP-LAND-EXPAND-261119 §1.3/§1.4, A1/A2; Platform KA 1415): PathfinderPro's lock words.
 * Kelly-sourced words must be BYTE-EQUAL to the approved D60 mockup. Always checked against the frozen copy
 * (test-fixtures/pfp-d60-approved.json); also checked against the mockup itself when its file is readable at the pinned
 * hash (Kelly's Mac, iCloud), and skipped cleanly where it is not (CI, another machine).
 */

interface Frozen {
  mockup: string;
  sha256: string;
  strings: Array<{ key: string; kind: D60Kind; mockup: string; text: string }>;
}
const FROZEN = JSON.parse(readFileSync(new URL("../test-fixtures/pfp-d60-approved.json", import.meta.url), "utf8")) as Frozen;
const PINNED_SHA256 = "31a8b00489d56ae65744f6741df0026b62893bbc2fd9f3dae7a3a163e34e9529";
const MOCKUP_PATH =
  process.env.PFP_D60_MOCKUP ??
  join(
    homedir(),
    "Library/Mobile Documents/com~apple~CloudDocs/ClearPath Utah Mortgage/Applications/~Application Docs/RELLO TO BE BUILT",
    "BUILD-|-WORKSTREAM/PFP-GATEWAY/mockup/land-expand/pfp-land-expand-261119.html",
  );

/** Every PFP string in the package, by the key the frozen copy uses. */
function pfpTexts(): Array<{ key: string; value: SourcedText }> {
  const out: Array<{ key: string; value: SourcedText }> = [];
  for (const slug of PFP_LOCKED_FEATURE_SLUGS) {
    const f = PFP_FEATURES[slug];
    out.push({ key: `PFP_FEATURES.${slug}.name`, value: f.name });
    if (f.value) out.push({ key: `PFP_FEATURES.${slug}.value`, value: f.value });
  }
  const walk = (prefix: string, node: unknown) => {
    if (node === null) return; // null means omit: no string here
    const o = node as Record<string, unknown>;
    if (typeof o.text === "string" && typeof o.source === "string") out.push({ key: prefix, value: o as unknown as SourcedText });
    else for (const [k, v] of Object.entries(o)) walk(`${prefix}.${k}`, v);
  };
  walk("PFP_LOCK_COPY", PFP_LOCK_COPY);
  walk("PFP_SETUP_COPY", PFP_SETUP_COPY);
  walk("PFP_HOME_COPY", PFP_HOME_COPY);
  return out;
}

test("PFP features: exactly the map's 14 locked slugs (§1.3), each with a name and a value; learnMore null for every slug (A2)", () => {
  assert.deepEqual(Object.keys(PFP_FEATURES).sort(), [...PFP_LOCKED_FEATURE_SLUGS].sort());
  assert.equal(PFP_LOCKED_FEATURE_SLUGS.length, 14);
  for (const slug of PFP_LOCKED_FEATURE_SLUGS) {
    assert.ok(PFP_FEATURES[slug].name.text.length > 0, slug);
    assert.ok(PFP_FEATURES[slug].value, `${slug}: value`);
    assert.equal(PFP_FEATURES[slug].learnMore, null, `${slug}: no /features page is live yet`);
  }
});

/** The one PFP string whose Kelly source is the 261130 walk (W14, v0.17.0), not the D60 mockup. */
const W14_KEY = "PFP_LOCK_COPY.buttons.startCheckYourRateTrial";
/** The D60 add-on sentence with its plan word slotted (K-1848, v0.18.0): kelly-sourced to D60 under the ruling's id. */
const K1848_KEY = "PFP_LOCK_COPY.banner.addOnToPlan";
/** The D60 add-on sentence with its plan words removed (K-1951, v0.19.0): kelly-sourced to D60 under the ruling's id. */
const K1951_KEY = "PFP_LOCK_COPY.banner.addOnNoPlan";

test("every PFP string has exactly one source, shipped or kelly; every kelly source is D60's, but the one W14 button", () => {
  const texts = pfpTexts();
  // 14 names + 14 values + 21 lock-UI (v0.13.0, v0.17.0, v0.18.0 and v0.19.0 add 1 each) + 19 Get set up (v0.11.0) + 14 Home (v0.12.0)
  assert.equal(texts.length, 82);
  for (const { key, value } of texts) {
    assert.ok(value.text.trim().length > 0, `${key}: empty`);
    const form = sourceForm(value.source);
    assert.ok(form !== null, `${key}: no valid source ("${value.source}")`);
    if (form === "kelly") assert.equal(value.source, key === W14_KEY ? KELLY_W14 : key === K1848_KEY ? KELLY_K1848 : key === K1951_KEY ? KELLY_K1951 : KELLY_D60, key);
    else assert.match(value.source, /^PathfinderPro /, `${key}: a shipped PFP string is sourced to PathfinderPro`);
  }
  // Which strings are shipped: the ten names MAP §1.4 lists. Everything else is Kelly's.
  const shipped = texts.filter(({ value }) => sourceForm(value.source) === "shipped").map(({ key }) => key);
  assert.deepEqual(shipped.sort(), [
    "bank-statement-advisor", "call-workstation", "dscr-advisor", "events", "exports", "hecm-advisor", "loan-programs",
    "pre-approval-letter", "quick-quote", "va-advisor",
  ].map((s) => `PFP_FEATURES.${s}.name`).sort());
});

test("a string with neither source fails (the package's rule, planted)", () => {
  for (const bad of [
    "",
    "Kelly said so",
    "kelly: D60",
    "kelly: D60 · pfp-land-expand-261119.html",
    "kelly: D60 · pfp-land-expand-261119.html · sha256 31a8b004",
    "kelly: D60 · pfp-land-expand-261119.html · sha256 31A8B00489D56AE6",
    "PathfinderPro src/x.tsx @ 23cb4758",
    "PathfinderPro src/x.tsx:12",
  ]) {
    assert.equal(sourceForm(bad), null, `"${bad}" must not pass as a source`);
  }
  assert.equal(sourceForm("PathfinderPro src/x.tsx:12 @ 23cb4758"), "shipped");
  assert.equal(sourceForm(KELLY_D60), "kelly");
  // The whole package: every string, old and new, has a valid form.
  const all: SourcedText[] = pfpTexts().map((t) => t.value);
  for (const raw of Object.values(UPGRADE_CONTENT)) {
    const e = raw as UpgradeContentEntry;
    for (const v of [e.displayName, e.tagline, e.explainer.title, ...e.explainer.points]) if (v) all.push(v);
  }
  assert.deepEqual(all.filter((v) => sourceForm(v.source) === null), []);
});

test("byte-equal to the frozen copy of the approved strings: every kelly string, no more and no fewer", () => {
  assert.equal(FROZEN.sha256, PINNED_SHA256);
  // The source every Kelly string carries names exactly the frozen artefact: its path and the first 16 hex of its hash.
  assert.equal(KELLY_D60, `kelly: D60 · ${FROZEN.mockup.replace(/^RELLO TO BE BUILT\//, "")} · sha256 ${FROZEN.sha256.slice(0, 16)}`);
  const kelly = pfpTexts().filter(({ value }) => sourceForm(value.source) === "kelly" && value.source === KELLY_D60);
  assert.deepEqual(kelly.map((k) => k.key).sort(), FROZEN.strings.map((s) => s.key).sort());
  // The only Kelly strings not sourced to D60 itself: the W14 button, the K-1848 slotted sentence and the K-1951
  // plan-less sentence, each tested against its own frozen copy below.
  assert.deepEqual(
    pfpTexts().filter(({ value }) => sourceForm(value.source) === "kelly" && value.source !== KELLY_D60).map((k) => k.key).sort(),
    [W14_KEY, K1848_KEY, K1951_KEY].sort(),
  );
  const byKey = new Map(FROZEN.strings.map((s) => [s.key, s]));
  for (const { key, value } of kelly) {
    const f = byKey.get(key)!;
    assert.equal(value.text, f.text, `${key}: differs from the approved words`);
    // The frozen text is what the mockup's own snippet renders as (no hand-typed copy in the fixture).
    assert.equal(deriveD60Text(f.kind, f.mockup), f.text, `${key}: frozen text does not follow from its mockup snippet`);
  }
});

test("byte-equal to the approved mockup itself, read at the pinned hash (skipped when the file is not readable here)", (t) => {
  let raw: Buffer;
  try {
    raw = readFileSync(MOCKUP_PATH);
  } catch {
    t.skip(`mockup not readable here (${MOCKUP_PATH}); the frozen copy above is still checked`);
    return;
  }
  const sha = createHash("sha256").update(raw).digest("hex");
  if (sha !== PINNED_SHA256) {
    t.skip(`mockup on disk is not the approved version (sha256 ${sha}); the frozen copy above is still checked`);
    return;
  }
  const src = raw.toString("utf8");
  for (const f of FROZEN.strings) assert.ok(src.includes(f.mockup), `${f.key}: snippet not in the approved mockup: ${f.mockup}`);
  // The banner frame is composed exactly as the templates say: `<name> <part>.`
  assert.ok(src.includes("${esc(nm)} ${esc(c.part)}."));
  // Shipped names print as the mockup's banner prints them ("The " dropped) — except the call workstation (see pfp.ts).
  for (const slug of PFP_LOCKED_FEATURE_SLUGS) {
    const m = new RegExp(`"${slug}":\\s*\\{[^}]*?long:"([^"]*)"`, "s").exec(src);
    assert.ok(m, slug);
    const bannerName = m[1].replace(/^The /, "");
    if (slug === "call-workstation") assert.notEqual(PFP_FEATURES[slug].name.text, bannerName);
    else assert.equal(PFP_FEATURES[slug].name.text, bannerName, slug);
  }
});

test("templates hold only {feature} (K-1848's one key also {plan}, once), and filling them leaves no brace", () => {
  for (const { key, value } of pfpTexts()) {
    const holes = value.text.match(/\{[^}]*\}/g) ?? [];
    for (const h of holes) assert.ok(h === "{feature}" || (key === K1848_KEY && h === "{plan}"), `${key}: ${h}`);
    if (key === K1848_KEY) assert.equal(holes.filter((h) => h === "{plan}").length, 1, key);
    const filled = value.text.replaceAll("{feature}", PFP_FEATURES["rate-widget"].name.text).replaceAll("{plan}", "Rates");
    assert.doesNotMatch(filled, /[{}]/, key);
  }
  assert.equal(PFP_LOCK_COPY.banner.full.text.replace("{feature}", PFP_FEATURES.events.name.text), "Events is part of Full PathfinderPro.");
});

test("copy rules: no PFP string breaks one; no price anywhere", () => {
  const broken = pfpTexts()
    .map(({ key, value }) => ({ key, rules: refusedCopy(value.text) }))
    .filter((r) => r.rules.length > 0);
  assert.deepEqual(broken, []);
  const json = JSON.stringify({ PFP_FEATURES, PFP_LOCK_COPY, PFP_SETUP_COPY, PFP_HOME_COPY });
  assert.doesNotMatch(json, /\$\s?\d|\bprice\b"?\s*:|\bamount\b"?\s*:/i);
});

/**
 * X2b (PFP GATEWAY; ruling K-812; MAP-LAND-EXPAND §5 LE-4b, A5): the Get set up card's words. They are Kelly strings, so
 * the tests above already hold them byte-equal to the frozen copy and (when readable) to the mockup, one source each, no
 * figures. These add the shape: keyed by PathfinderPro's step ids, no billing, labels only for the two new steps, and
 * the identity lines null for the reason the README gives.
 */
test("Get set up: keyed by exactly PathfinderPro's eight step ids (setup-progress.ts @ 4102cabd), no billing", () => {
  assert.deepEqual([...PFP_SETUP_STEP_IDS], [
    "lenders", "comp", "identity", "compliance", "check-your-rate", "test-quote", "rate-widget", "email-signature",
  ]);
  assert.deepEqual(Object.keys(PFP_SETUP_COPY.steps), [...PFP_SETUP_STEP_IDS]);
  assert.doesNotMatch(JSON.stringify(PFP_SETUP_COPY), /billing|payment/i);
});

test("Get set up: a label only for the two steps PathfinderPro has no title for; every other line sourced or null", () => {
  const labelled = PFP_SETUP_STEP_IDS.filter((id) => "label" in PFP_SETUP_COPY.steps[id]);
  assert.deepEqual(labelled, ["test-quote", "email-signature"]);
  for (const id of PFP_SETUP_STEP_IDS) {
    const s = PFP_SETUP_COPY.steps[id];
    for (const v of [s.where, s.rule]) if (v !== null) assert.equal(v.source, KELLY_D60, id);
    if (s.rule) assert.match(s.rule.text, /^Checks off when /, id);
  }
  // identity's mockup lines name NMLS (copy rule 4), so they are null: the card renders nothing there.
  assert.equal(PFP_SETUP_COPY.steps.identity.where, null);
  assert.equal(PFP_SETUP_COPY.steps.identity.rule, null);
  assert.ok(refusedCopy("your NMLS").includes("NMLS"), "the rule that nulls them exists");
});

test("Get set up: no count is templated (templates hold only {feature}); the footer reads in the mockup's order", () => {
  for (const { key, value } of pfpTexts().filter((t) => t.key.startsWith("PFP_SETUP_COPY."))) {
    assert.doesNotMatch(value.text, /[{}$]|\d/, `${key}: no hole, no figure`);
  }
  assert.deepEqual(Object.keys(PFP_SETUP_COPY.footer), ["goTo", "neverTicked"]);
});

test("Get set up: the identity lines the package leaves null are the mockup's NMLS lines (skipped when the file is not readable here)", (t) => {
  let raw: Buffer;
  try {
    raw = readFileSync(MOCKUP_PATH);
  } catch {
    t.skip(`mockup not readable here (${MOCKUP_PATH})`);
    return;
  }
  if (createHash("sha256").update(raw).digest("hex") !== PINNED_SHA256) {
    t.skip("mockup on disk is not the approved version");
    return;
  }
  const src = raw.toString("utf8");
  const block = src.slice(src.indexOf("identity:  {title:"), src.indexOf("compliance:{title:"));
  const where = /where:"([^"]*)"/.exec(block)![1];
  const rule = /rule:"([^"]*)"/.exec(block)![1];
  assert.ok(refusedCopy(where).includes("NMLS"), where);
  assert.ok(refusedCopy(rule).includes("NMLS"), rule);
  // Every frozen Get set up snippet occurs exactly once in the approved file (no ambiguous source).
  for (const f of FROZEN.strings.filter((s) => s.key.startsWith("PFP_SETUP_COPY."))) {
    assert.equal(src.split(f.mockup).length - 1, 1, `${f.key}: snippet must occur exactly once`);
  }
});

/**
 * X2c (PFP GATEWAY; ruling K-822; MAP §2): the gateway Home's words. As Kelly strings, the tests above already hold them
 * byte-equal to the frozen copy and the mockup, one source each, no figures. These add: no hole and no digit anywhere
 * in the Home copy, and the words the KA ruled out (a count, a time, a second hole) are absent.
 */
test("Home: no hole, no figure; every string is Kelly's D60", () => {
  const home = pfpTexts().filter((t) => t.key.startsWith("PFP_HOME_COPY."));
  assert.equal(home.length, 14);
  for (const { key, value } of home) {
    assert.equal(value.source, KELLY_D60, key);
    assert.doesNotMatch(value.text, /[{}$]|\d/, `${key}: no hole, no figure`);
  }
});

test("Home: the words with a count, a time or a second hole are NOT in the package (listed for the KA)", () => {
  const all = pfpTexts().map((t) => t.value.text).join("\n");
  for (const out of ["leads this week", "sheet in", "Next:", "shown", "Live on your website", "Not on your website yet", "Pricing your Check Your Rate page", "Sample data", "Search name"]) {
    assert.ok(!all.includes(out), `"${out}" must not be in the package`);
  }
});

test("Home: every frozen Home snippet occurs exactly once in the approved mockup (skipped when the mockup isn't readable)", (t) => {
  let raw: Buffer;
  try {
    raw = readFileSync(MOCKUP_PATH);
  } catch {
    t.skip("mockup not readable here");
    return;
  }
  if (createHash("sha256").update(raw).digest("hex") !== PINNED_SHA256) {
    t.skip("mockup on disk is not the approved version");
    return;
  }
  const src = raw.toString("utf8");
  for (const f of FROZEN.strings.filter((s) => s.key.startsWith("PFP_HOME_COPY."))) {
    assert.equal(src.split(f.mockup).length - 1, 1, `${f.key}: snippet must occur exactly once`);
  }
});

/**
 * X2d (PFP GATEWAY; rulings K-824, K-834; prompt 608): the locked-item screen-reader text, word for word from the D60
 * mockup's :832 line, as a template over the package's own feature name. The derive rule is widened by ONE exact hole
 * (`D60_FEATURE_HOLES[2]`); these tests hold that it is the only widening and that near forms still fail.
 */
const SR_832 = ', locked: opens a preview of ${esc(F[slug].long.replace(/^The /,""))}';

test("X2d: the :832 sr text is a {feature} template, frozen from the mockup's own snippet", () => {
  assert.equal(PFP_LOCK_COPY.menu.lockedOpensPreview.text, ", locked: opens a preview of {feature}");
  assert.equal(PFP_LOCK_COPY.menu.lockedOpensPreview.source, KELLY_D60);
  assert.equal(deriveD60Text("template", SR_832), PFP_LOCK_COPY.menu.lockedOpensPreview.text);
  const frozen = FROZEN.strings.find((f) => f.key === "PFP_LOCK_COPY.menu.lockedOpensPreview");
  assert.deepEqual(frozen, { key: "PFP_LOCK_COPY.menu.lockedOpensPreview", kind: "template", mockup: SR_832, text: PFP_LOCK_COPY.menu.lockedOpensPreview.text });
  assert.equal(
    PFP_LOCK_COPY.menu.lockedOpensPreview.text.replace("{feature}", PFP_FEATURES["refi-radar"].name.text),
    ", locked: opens a preview of Refi Radar",
  );
});

test("X2d: the derive rule turns exactly three exact holes into {feature}, and only them", () => {
  assert.deepEqual([...D60_FEATURE_HOLES], ["${esc(nm)}", "${esc(F[slug].long)}", '${esc(F[slug].long.replace(/^The /,""))}']);
  for (const hole of D60_FEATURE_HOLES) assert.equal(deriveD60Text("template", `a ${hole} b`), "a {feature} b", hole);
  // Near forms are code, not words: each stays in the derived text with its `${`, so it can never equal a frozen string.
  const near = [
    "${esc(label)}",
    "${esc(F[slug].short)}",
    "${F[slug].long.replace(/^The /,\"\")}",
    '${esc(F[slug].long.replace(/^A /,""))}',
    '${esc(F[slug].long.replace(/^The /,"x"))}',
    '${esc(F[other].long.replace(/^The /,""))}',
    '${esc(F[slug].long.replace(/^The /,"").toUpperCase())}',
    '${esc(F[slug].long.replace(/^The /,""))} ${esc(label)}',
    "${esc(F[slug].long.replace(/^The /,''))}",
    "${esc( nm )}",
  ];
  for (const form of near) {
    const out = deriveD60Text("template", `, locked: opens a preview of ${form}`);
    assert.match(out, /\$\{/, `${form} must not derive to words`);
    assert.ok(!FROZEN.strings.some((f) => f.text === out), form);
  }
  // A {feature} template never holds more than one hole.
  for (const { key, value } of pfpTexts()) assert.ok((value.text.match(/\{feature\}/g) ?? []).length <= 1, key);
});

test("X2d: the :832 snippet occurs once in the approved mockup, and its hole is the package name (skipped when the mockup isn't readable)", (t) => {
  let raw: Buffer;
  try {
    raw = readFileSync(MOCKUP_PATH);
  } catch {
    t.skip("mockup not readable here");
    return;
  }
  if (createHash("sha256").update(raw).digest("hex") !== PINNED_SHA256) {
    t.skip("mockup on disk is not the approved version");
    return;
  }
  const src = raw.toString("utf8");
  assert.equal(src.split(SR_832).length - 1, 1);
  // The widened hole is used nowhere else in the mockup's copy (so it widens only this string).
  const hole = D60_FEATURE_HOLES[2];
  assert.equal(src.split(hole).length - 1, 1);
  // F[slug].long with "The " dropped is the package's name for every slug but the call workstation (see pfp.ts).
  for (const slug of PFP_LOCKED_FEATURE_SLUGS) {
    const m = new RegExp(`"${slug}":\\s*\\{[^}]*?long:"([^"]*)"`, "s").exec(src);
    assert.ok(m, slug);
    const filled = m[1].replace(/^The /, "");
    if (slug === "call-workstation") assert.notEqual(PFP_FEATURES[slug].name.text, filled);
    else assert.equal(PFP_FEATURES[slug].name.text, filled, slug);
  }
});

/**
 * DEMO-1 (PFP GATEWAY; K-900…K-903): the public demo's one word. Kelly approved it in chat (K-901); the unit doc records
 * it as the label "Demo". The frozen copy holds the doc's line at the approval hash; the word is the quoted text in it.
 */
interface FrozenDemo {
  doc: string;
  sha256: string;
  snippet: string;
  text: string;
}
const FROZEN_DEMO = JSON.parse(
  readFileSync(new URL("../test-fixtures/pfp-demo-approved.json", import.meta.url), "utf8"),
) as FrozenDemo;
const DEMO_DOC_PATH =
  process.env.PFP_DEMO_UNIT_DOC ??
  join(
    homedir(),
    "Library/Mobile Documents/com~apple~CloudDocs/ClearPath Utah Mortgage/Applications/~Application Docs/RELLO TO BE BUILT",
    "BUILD-|-WORKSTREAM/PFP-GATEWAY/UNIT-PUBLIC-DEMO-261120.md",
  );

/** The one quoted word in the doc's line: the approved text, never hand-typed. */
function quotedWord(snippet: string): string | null {
  const m = /"([^"]+)"/.exec(snippet);
  return m ? m[1] : null;
}

test("Demo: one kelly-sourced word, naming the unit doc at the frozen hash; byte-equal to the doc's quoted word", () => {
  assert.deepEqual(Object.keys(PFP_DEMO_COPY), ["label"]);
  const label = PFP_DEMO_COPY.label;
  assert.equal(sourceForm(label.source), "kelly");
  assert.equal(label.source, KELLY_DEMO);
  assert.equal(KELLY_DEMO, `kelly: K-901 · ${FROZEN_DEMO.doc.replace(/^RELLO TO BE BUILT\//, "")} · sha256 ${FROZEN_DEMO.sha256.slice(0, 16)}`);
  assert.equal(quotedWord(FROZEN_DEMO.snippet), FROZEN_DEMO.text);
  assert.equal(label.text, FROZEN_DEMO.text);
  // The rule can fail: a paraphrase or a case change is not the approved word.
  for (const wrong of ["demo", "DEMO", "Demo mode", "Sample", "Demo "]) assert.notEqual(wrong, FROZEN_DEMO.text, wrong);
  assert.deepEqual(refusedCopy(label.text), []);
});

test("Demo: the word occurs in the unit doc's approval line (skipped when the doc is not readable here)", (t) => {
  let raw: Buffer;
  try {
    raw = readFileSync(DEMO_DOC_PATH);
  } catch {
    t.skip("unit doc not readable on this machine");
    return;
  }
  const text = raw.toString("utf8");
  const hash = createHash("sha256").update(raw).digest("hex");
  // The doc may grow after the pin. The approval line itself must still be there, once.
  assert.equal(text.split(FROZEN_DEMO.snippet).length - 1, 1, "the approval line occurs exactly once");
  if (hash !== FROZEN_DEMO.sha256) t.diagnostic(`doc changed since the pin (${hash.slice(0, 16)}); the approval line is unchanged`);
});

/**
 * W14 (Kelly's PFP walk 261130; K-1821; Platform KA 2565): the Check Your Rate lock's primary button for a buyer who
 * has never had the add-on. A new key beside addCheckYourRate, which stays as it is for a buyer whose trial was used.
 * Kelly said the words aloud on the walk; the walk doc quotes him and records the button text. The frozen copy holds
 * both lines at the walk doc's hash; the text is the quoted button text, never hand-typed.
 */
interface FrozenW14 {
  doc: string;
  sha256: string;
  kellySaid: string;
  snippet: string;
  text: string;
}
const FROZEN_W14 = JSON.parse(
  readFileSync(new URL("../test-fixtures/pfp-w14-approved.json", import.meta.url), "utf8"),
) as FrozenW14;
const W14_DOC_PATH =
  process.env.PFP_W14_WALK_DOC ??
  join(
    homedir(),
    "Library/Mobile Documents/com~apple~CloudDocs/ClearPath Utah Mortgage/Applications/~Application Docs/RELLO TO BE BUILT",
    "BUILD-|-WORKSTREAM/PFP-GATEWAY/WALK-PFP-KELLY-261130.md",
  );

test("W14: buttons.startCheckYourRateTrial is the walk's button text, kelly-sourced to the walk doc at the frozen hash", () => {
  const b = PFP_LOCK_COPY.buttons.startCheckYourRateTrial;
  assert.equal(sourceForm(b.source), "kelly");
  assert.equal(b.source, KELLY_W14);
  assert.equal(KELLY_W14, `kelly: K-1821 · ${FROZEN_W14.doc.replace(/^RELLO TO BE BUILT\//, "")} · sha256 ${FROZEN_W14.sha256.slice(0, 16)}`);
  assert.equal(quotedWord(FROZEN_W14.snippet), FROZEN_W14.text);
  assert.equal(b.text, FROZEN_W14.text);
  assert.equal(b.text, "Start your free 14-day trial");
  // Kelly's own words hold the text, lower-cased: the button differs from what he said only by its first capital.
  assert.ok(FROZEN_W14.kellySaid.includes(b.text.toLowerCase()), "Kelly's words hold the button text");
  assert.equal(b.text.slice(1), b.text.toLowerCase().slice(1));
  // The rule can fail: near forms are not the approved words.
  for (const wrong of ["Start your free 14 day trial", "Start your 14-day free trial", "Start 14-day trial", "start your free 14-day trial", "Start Your Free 14-Day Trial", "Start your free 14-day trial."]) {
    assert.notEqual(wrong, b.text, wrong);
  }
  assert.deepEqual(refusedCopy(b.text), []);
});

test("W14: addCheckYourRate is unchanged and still D60's; the two buttons are different words", () => {
  assert.equal(PFP_LOCK_COPY.buttons.addCheckYourRate.text, "Add Check Your Rate");
  assert.equal(PFP_LOCK_COPY.buttons.addCheckYourRate.source, KELLY_D60);
  assert.notEqual(PFP_LOCK_COPY.buttons.startCheckYourRateTrial.text, PFP_LOCK_COPY.buttons.addCheckYourRate.text);
  assert.deepEqual(Object.keys(PFP_LOCK_COPY.buttons), [
    "startTrial", "addCheckYourRate", "startCheckYourRateTrial", "addRefiRadar", "addRates", "learnMore", "learnMoreLabel",
  ]);
});

test("W14: Kelly's words and the button line each occur once in the walk doc (skipped when the doc is not readable here)", (t) => {
  let raw: Buffer;
  try {
    raw = readFileSync(W14_DOC_PATH);
  } catch {
    t.skip("walk doc not readable on this machine");
    return;
  }
  const text = raw.toString("utf8");
  const hash = createHash("sha256").update(raw).digest("hex");
  // The walk doc grows as items close. The two lines themselves must still be there, once each.
  assert.equal(text.split(FROZEN_W14.kellySaid).length - 1, 1, "Kelly's words occur exactly once");
  assert.equal(text.split(FROZEN_W14.snippet).length - 1, 1, "the button line occurs exactly once");
  if (hash !== FROZEN_W14.sha256) t.diagnostic(`doc changed since the pin (${hash.slice(0, 16)}); both lines are unchanged`);
});

/**
 * K-1848 (PFP GATEWAY KA 1147, on a4-1148A; walk W15) — a KA ruling, not Kelly's words: the add-on banner names the
 * buyer's own plan. The text is D60's addOn sentence with its one plan word ("Rates", wrong for a Signature buyer) turned
 * into {plan}; nothing else changes. Its source cites the D60 mockup under the ruling's id. The consumer fills {plan}
 * with the plan words PathfinderPro already shows the same buyer (frozen with their shipped source).
 */
interface FrozenK1848 {
  from: string;
  d60Text: string;
  slottedWord: string;
  slot: string;
  text: string;
  planWords: { source: string; words: string[] };
}
const FROZEN_K1848 = JSON.parse(
  readFileSync(new URL("../test-fixtures/pfp-k1848-plan-slot.json", import.meta.url), "utf8"),
) as FrozenK1848;

test("K-1848: banner.addOnToPlan is D60's addOn sentence with only its plan word slotted, kelly-sourced to D60 under K-1848", () => {
  const s = PFP_LOCK_COPY.banner.addOnToPlan;
  assert.equal(s.text, FROZEN_K1848.text);
  assert.equal(s.source, KELLY_K1848);
  assert.equal(sourceForm(KELLY_K1848), "kelly");
  // The cited artefact is D60's own (same path and hash), only the id names the ruling.
  assert.equal(KELLY_K1848, KELLY_D60.replace(/^kelly: D60 · /, "kelly: K-1848 · "));
  // The D60 sentence is unchanged and is the frozen one; the slotted word occurs in it exactly once.
  assert.equal(FROZEN_K1848.from, "PFP_LOCK_COPY.banner.addOn");
  assert.equal(PFP_LOCK_COPY.banner.addOn.text, FROZEN_K1848.d60Text);
  assert.equal(PFP_LOCK_COPY.banner.addOn.source, KELLY_D60);
  assert.equal(FROZEN_K1848.d60Text.split(FROZEN_K1848.slottedWord).length - 1, 1);
  // So the new text IS the D60 sentence with that one word replaced by the slot, and filling it back gives D60 byte for byte.
  assert.equal(s.text, FROZEN_K1848.d60Text.replace(FROZEN_K1848.slottedWord, FROZEN_K1848.slot));
  assert.equal(s.text.replace("{plan}", "Rates"), PFP_LOCK_COPY.banner.addOn.text);
  // The values come from shipped PathfinderPro, and each fill passes the copy rules.
  assert.equal(sourceForm(FROZEN_K1848.planWords.source), "shipped");
  assert.deepEqual(FROZEN_K1848.planWords.words, ["Rates", "Signature"]);
  for (const w of FROZEN_K1848.planWords.words) {
    const filled = s.text.replace("{plan}", w).replace("{feature}", PFP_FEATURES["refi-radar"].name.text);
    assert.deepEqual(refusedCopy(filled), [], filled);
  }
  assert.equal(
    s.text.replace("{plan}", "Signature").replace("{feature}", PFP_FEATURES["refi-radar"].name.text),
    "Refi Radar is an add-on to your Signature plan.",
  );
  // The rule can fail: near forms are not the slotted sentence.
  for (const wrong of ["{feature} is an add-on to your {plan}.", "{feature} is an add-on to the {plan} plan.", "{feature} is an add-on to your {plan} plan", "{feature} is an add on to your {plan} plan."]) {
    assert.notEqual(wrong, s.text, wrong);
  }
});

/**
 * K-1951 (PFP GATEWAY KA 1147; rulings K-1924 and K-1951) — a KA ruling, not Kelly's words: a lock line never names a
 * plan the buyer doesn't have. The text is D60's addOn sentence with its plan words (" to your Rates plan") removed;
 * nothing is typed. Its source cites the D60 mockup under the ruling's id (the K-1848 form); the ruling's own sentence
 * is kept word for word in the frozen fixture. PathfinderPro shows it where its plan has no word (a gateway-cyr buyer
 * with Check Your Rate off, on the Check Your Rate lock page).
 */
interface FrozenK1951 {
  from: string;
  d60Text: string;
  removed: string;
  text: string;
  ruling: string;
}
const FROZEN_K1951 = JSON.parse(
  readFileSync(new URL("../test-fixtures/pfp-k1951-no-plan.json", import.meta.url), "utf8"),
) as FrozenK1951;

test("K-1951: banner.addOnNoPlan is D60's addOn sentence with its plan words removed, kelly-sourced to D60 under K-1951", () => {
  const s = PFP_LOCK_COPY.banner.addOnNoPlan;
  assert.equal(s.text, FROZEN_K1951.text);
  assert.equal(s.source, KELLY_K1951);
  assert.equal(sourceForm(KELLY_K1951), "kelly");
  // The cited artefact is D60's own (same path and hash); only the id names the ruling.
  assert.equal(KELLY_K1951, KELLY_D60.replace(/^kelly: D60 · /, "kelly: K-1951 · "));
  // The ruling is recorded word for word.
  assert.equal(
    FROZEN_K1951.ruling,
    "KA ruling K-1924/K-1951 (PFP GATEWAY KA 1147, 2026-12-01): a lock line never names a plan the buyer doesn't have",
  );
  // The D60 sentence is unchanged and is the frozen one; the removed words occur in it exactly once.
  assert.equal(FROZEN_K1951.from, "PFP_LOCK_COPY.banner.addOn");
  assert.equal(PFP_LOCK_COPY.banner.addOn.text, FROZEN_K1951.d60Text);
  assert.equal(PFP_LOCK_COPY.banner.addOn.source, KELLY_D60);
  assert.equal(FROZEN_K1951.d60Text.split(FROZEN_K1951.removed).length - 1, 1);
  // So the new text IS the D60 sentence with those words taken out, and nothing else changed.
  assert.equal(s.text, FROZEN_K1951.d60Text.replace(FROZEN_K1951.removed, ""));
  // It names no plan, holds only {feature}, and passes the copy rules once filled.
  assert.doesNotMatch(s.text, /\bplan\b|Rates|Signature|\{plan\}/i);
  assert.deepEqual(s.text.match(/\{[^}]*\}/g), ["{feature}"]);
  const filled = s.text.replace("{feature}", PFP_FEATURES["check-your-rate"].name.text);
  assert.equal(filled, "Check Your Rate is an add-on.");
  assert.deepEqual(refusedCopy(filled), [], filled);
  // The neighbours are untouched.
  assert.equal(PFP_LOCK_COPY.banner.addOnToPlan.text, "{feature} is an add-on to your {plan} plan.");
  // The rule can fail: near forms are not the plan-less sentence.
  for (const wrong of ["{feature} is an add-on", "{feature} is an add on.", "{feature} is an add-on to your plan.", "{feature} is an add-on to your Rates plan."]) {
    assert.notEqual(wrong, s.text, wrong);
  }
});
