// Consumer test: install the PACKED package into a fresh project and load it the
// way consumers do. Run by .husky/pre-push after `npm run compile`.
//
// WHY (PLATFORM AUDIT 78 GD-46): the tsx unit tests and a tsc check of the source
// were green while the shipped dist/ could not be imported by plain Node: it
// re-exported extensionless "./products". Only a real install of the real
// artifact sees that. Hence:
//   1. `npm pack` this repo into a temp dir (exactly the files a git install gets);
//   2. install that tarball into a fresh temp project;
//   3. plain Node (`node --input-type=module -e`) imports the package by name and
//      checks every runtime export the README names;
//   4. tsc --noEmit of a one-file TypeScript consumer, once with NodeNext and once
//      with Bundler resolution;
//   5. the temp dirs are removed in `finally`.
// Any failure exits 1. Nothing here is optional and nothing is swallowed.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PKG = "@rello-platform/upgrade-content";
const TSC = join(REPO, "node_modules", "typescript", "bin", "tsc");

// EVERY runtime export of the package (types are checked by the tsc step). A-1461: the import and require checks
// assert the namespace's key set EQUALS this list, so an export added to src/index.ts without being listed here (and
// so without a check below) fails the push. It held 19 of the 20 until sourceForm was added.
const RUNTIME_EXPORTS = [
  "GROWTH_PRODUCTS", "RELLO_APP_SLUG",
  "APP_PUBLIC_HOSTS", "RELLO_SITE_HOST",
  "UPGRADE_CONTENT", "shippedUpgradePaths",
  "PEER_STORIES", "assertPeerStory",
  "COPY_RULES", "refusedCopy",
  "KELLY_D60", "PFP_FEATURES", "PFP_LOCKED_FEATURE_SLUGS", "PFP_LOCK_COPY",
  "PFP_SETUP_COPY", "PFP_SETUP_STEP_IDS", "PFP_HOME_COPY",
  "KELLY_DEMO", "PFP_DEMO_COPY",
  "KELLY_W14", "KELLY_K1848", "KELLY_K1951",
  "sourceForm",
];

const RUNTIME_CHECK = `
import assert from "node:assert/strict";
import * as m from "${PKG}";
import { APP_SLUGS, PLATFORM_BRAND } from "@rello-platform/slugs";
const want = ${JSON.stringify(RUNTIME_EXPORTS)};
assert.deepEqual(Object.keys(m).sort(), [...want].sort(), "import: the runtime exports are not exactly the listed set");
assert.equal(m.sourceForm(m.KELLY_D60), "kelly");
assert.equal(m.sourceForm(m.UPGRADE_CONTENT.rello.displayName.source), "shipped");
assert.equal(m.sourceForm("no source at all"), null);
const slugs = [...APP_SLUGS].sort();
assert.deepEqual(Object.keys(m.GROWTH_PRODUCTS).sort(), slugs, "GROWTH_PRODUCTS keys != APP_SLUGS");
assert.equal(m.RELLO_APP_SLUG, "rello");
assert.equal(Object.keys(m.APP_PUBLIC_HOSTS).length, 9, "APP_PUBLIC_HOSTS should have 9 entries");
assert.equal(m.APP_PUBLIC_HOSTS.rello, "hellorallyroo.com", "APP_PUBLIC_HOSTS.rello must be the new hub host");
assert.equal(m.RELLO_SITE_HOST, null);
assert.deepEqual(Object.keys(m.UPGRADE_CONTENT).sort(), slugs, "UPGRADE_CONTENT keys != APP_SLUGS");
assert.equal(typeof m.UPGRADE_CONTENT.rello.displayName.text, "string");
// v0.15.0 (RALLYROO): the platform name in the installed package is the installed slugs' PLATFORM_BRAND.name.
assert.equal(m.UPGRADE_CONTENT.rello.displayName.text, PLATFORM_BRAND.name);
assert.equal(m.UPGRADE_CONTENT.rello.explainer.title.text, "The " + PLATFORM_BRAND.name + " Ecosystem");
assert.ok(Array.isArray(m.PEER_STORIES));
assert.equal(m.PEER_STORIES.length, 0);
assert.equal(typeof m.assertPeerStory, "function");
assert.throws(() => m.assertPeerStory({ headline: "h", body: "b", customerTenantId: "t" }), /consentRecordedAt/);
assert.equal(typeof m.refusedCopy, "function");
assert.ok(m.refusedCopy("Only $49/mo").includes("currency figure"));
assert.deepEqual(m.refusedCopy("Run better open houses"), []);
assert.ok(Array.isArray(m.COPY_RULES) && m.COPY_RULES.length > 0);
assert.deepEqual(Object.keys(m.PFP_SETUP_COPY.steps), [...m.PFP_SETUP_STEP_IDS]);
assert.equal(m.PFP_SETUP_COPY.title.source, m.KELLY_D60);
assert.equal(m.PFP_SETUP_COPY.steps.identity.rule, null);
assert.equal(m.PFP_HOME_COPY.rates.title.source, m.KELLY_D60);
// v0.17.0 (W14): the trial button is its own key; addCheckYourRate is unchanged.
assert.equal(m.PFP_LOCK_COPY.buttons.startCheckYourRateTrial.text, "Start your free 14-day trial");
assert.equal(m.PFP_LOCK_COPY.buttons.startCheckYourRateTrial.source, m.KELLY_W14);
assert.equal(m.sourceForm(m.KELLY_W14), "kelly");
assert.equal(m.PFP_LOCK_COPY.buttons.addCheckYourRate.text, "Add Check Your Rate");
// v0.18.0 (K-1848): the add-on sentence with its plan word slotted; addOn is unchanged.
assert.equal(m.PFP_LOCK_COPY.banner.addOnToPlan.text, "{feature} is an add-on to your {plan} plan.");
assert.equal(m.PFP_LOCK_COPY.banner.addOnToPlan.source, m.KELLY_K1848);
assert.equal(m.sourceForm(m.KELLY_K1848), "kelly");
assert.equal(m.PFP_LOCK_COPY.banner.addOn.text, "{feature} is an add-on to your Rates plan.");
// v0.19.0 (K-1951): the add-on sentence with no plan named; addOn and addOnToPlan are unchanged.
assert.equal(m.PFP_LOCK_COPY.banner.addOnNoPlan.text, "{feature} is an add-on.");
assert.equal(m.PFP_LOCK_COPY.banner.addOnNoPlan.source, m.KELLY_K1951);
assert.equal(m.sourceForm(m.KELLY_K1951), "kelly");
assert.equal(m.PFP_LOCK_COPY.banner.addOnToPlan.text, "{feature} is an add-on to your {plan} plan.");
assert.equal(typeof m.shippedUpgradePaths, "function");
assert.deepEqual(m.shippedUpgradePaths(["the-oven"]), []);
assert.deepEqual(m.shippedUpgradePaths(["home-ready"]), ["home-ready"]);
assert.deepEqual(m.shippedUpgradePaths(["open-house-hub"]), ["open-house-hub"]);
assert.deepEqual(m.shippedUpgradePaths(["market-intel"]), ["market-intel"]);
assert.deepEqual(m.shippedUpgradePaths(["home-stretch"]), ["home-stretch"]);
console.log("runtime: the " + want.length + " runtime exports are exactly the listed set; import checks pass in plain Node " + process.version);
`;

const CJS_CHECK = `
const assert = require("node:assert/strict");
const resolved = require.resolve("${PKG}");
assert.match(resolved, /dist[\\/]index\\.js$/, "require.resolve: " + resolved);
const m = require("${PKG}");
const want = ${JSON.stringify(RUNTIME_EXPORTS)};
assert.deepEqual(Object.keys(m).sort(), [...want].sort(), "require: the runtime exports are not exactly the listed set");
assert.equal(m.sourceForm(m.KELLY_DEMO), "kelly");
assert.equal(m.PFP_DEMO_COPY.label.text, "Demo");
console.log("commonjs: require() resolves dist/index.js; its " + want.length + " exports are exactly the listed set in plain Node " + process.version);
`;

const TS_CONSUMER = `
import {
  GROWTH_PRODUCTS, RELLO_APP_SLUG, APP_PUBLIC_HOSTS, RELLO_SITE_HOST, UPGRADE_CONTENT,
  shippedUpgradePaths, PEER_STORIES, assertPeerStory, COPY_RULES, refusedCopy,
  type ProductKind, type ProductEntry, type GrowthProductSlug, type StandaloneProductSlug,
  type BundleProductSlug, type HostedProductSlug, type UpgradeContentEntry, type SourcedText,
  type ExplainerPoints, type PeerStory, type CopyRule,
  PFP_SETUP_COPY, PFP_SETUP_STEP_IDS, type PfpSetupStepId, type PfpSetupStepCopy, PFP_HOME_COPY,
  PFP_LOCK_COPY, KELLY_W14, KELLY_K1848, KELLY_K1951,
} from "${PKG}";

const kind: ProductKind = GROWTH_PRODUCTS["home-ready"].kind;
const entry: ProductEntry = GROWTH_PRODUCTS.rello;
const slug: GrowthProductSlug = RELLO_APP_SLUG as GrowthProductSlug;
const standalone: StandaloneProductSlug = "home-ready";
const bundle: BundleProductSlug = "rello";
const hosted: HostedProductSlug = bundle;
const host: string = APP_PUBLIC_HOSTS[hosted];
const site: string | null = RELLO_SITE_HOST;
const content: UpgradeContentEntry = UPGRADE_CONTENT[standalone];
const name: SourcedText | null = content.displayName;
const points: ExplainerPoints = content.explainer.points;
const stories: readonly PeerStory[] = PEER_STORIES;
const rules: readonly CopyRule[] = COPY_RULES;
const refused: string[] = refusedCopy("x");
const shipped: StandaloneProductSlug[] = shippedUpgradePaths([standalone]);
const maybe: unknown = {};
assertPeerStory(maybe);
const narrowed: PeerStory = maybe;
const stepId: PfpSetupStepId = PFP_SETUP_STEP_IDS[0];
const stepCopy: PfpSetupStepCopy = PFP_SETUP_COPY.steps[stepId];
const setupTitle: SourcedText = PFP_SETUP_COPY.title;
const homeChip: SourcedText = PFP_HOME_COPY.recentCalls.chips.new;
const trialButton: SourcedText = PFP_LOCK_COPY.buttons.startCheckYourRateTrial;
const trialSource: string = KELLY_W14;
const planSentence: SourcedText = PFP_LOCK_COPY.banner.addOnToPlan;
const planSource: string = KELLY_K1848;
const noPlanSentence: SourcedText = PFP_LOCK_COPY.banner.addOnNoPlan;
const noPlanSource: string = KELLY_K1951;
// The types are real, not \`any\`: each of these must be a compile error.
// @ts-expect-error not a product slug
UPGRADE_CONTENT["not-an-app"];
// @ts-expect-error The Oven is a rello-feature, never a standalone app
const notStandalone: StandaloneProductSlug = "the-oven";
// @ts-expect-error no price field exists
content.price;
// @ts-expect-error billing is not a Get set up step
PFP_SETUP_COPY.steps.billing;
// @ts-expect-error no count words in the Home copy
PFP_HOME_COPY.cyr.leadsThisWeek;
export { homeChip, stepCopy, setupTitle, kind, entry, slug, host, site, name, points, stories, rules, refused, shipped, narrowed, notStandalone };
`;

function run(cmd, args, opts) {
  try {
    return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...opts });
  } catch (err) {
    // A spawn failure (ENOENT, timeout) has no status: name its code and message.
    const how = err.status ?? err.signal ?? `${err.code ?? "spawn error"}: ${err.message}`;
    const out = [err.stdout, err.stderr].filter(Boolean).join("\n").trim();
    throw new Error(`${[cmd, ...args].join(" ").slice(0, 200)}\n  exited ${how}\n${out}`);
  }
}

const root = mkdtempSync(join(tmpdir(), "upgrade-content-consumer-"));
let failed = false;
try {
  const packDir = join(root, "pack");
  const app = join(root, "app");
  run("mkdir", ["-p", packDir, app]);

  const packed = JSON.parse(run("npm", ["pack", "--json", "--pack-destination", packDir], { cwd: REPO, timeout: 120_000 }));
  const tarball = join(packDir, packed[0].filename);
  console.log(`packed: ${packed[0].filename} (${packed[0].entryCount} files)`);

  writeFileSync(join(app, "package.json"), JSON.stringify({ name: "upgrade-content-consumer", private: true, type: "module" }, null, 2));
  run("npm", ["install", "--no-audit", "--no-fund", "--no-package-lock", "--ignore-scripts", tarball], { cwd: app, timeout: 300_000 });
  console.log("installed the tarball into a fresh project");

  process.stdout.write(run(process.execPath, ["--input-type=module", "-e", RUNTIME_CHECK], { cwd: app, timeout: 60_000 }));
  // CommonJS (K-997): `require` resolves the package through the `default` condition and loads the ESM entry through
  // Node's require of an ES module. This is how `tsx` loads a .ts script in a package without "type": "module".
  process.stdout.write(run(process.execPath, ["--input-type=commonjs", "-e", CJS_CHECK], { cwd: app, timeout: 60_000 }));

  writeFileSync(join(app, "consumer.ts"), TS_CONSUMER);
  for (const [label, flags] of [
    ["NodeNext", ["--module", "nodenext", "--moduleResolution", "nodenext"]],
    ["Bundler", ["--module", "esnext", "--moduleResolution", "bundler"]],
  ]) {
    run(process.execPath, [TSC, "--noEmit", "--strict", "--target", "es2022", ...flags, "consumer.ts"], { cwd: app, timeout: 120_000 });
    console.log(`types: tsc --noEmit consumer.ts OK (${label})`);
  }
  console.log("consumer test: PASS");
} catch (err) {
  failed = true;
  console.error(`consumer test: FAIL\n${err instanceof Error ? err.message : String(err)}`);
} finally {
  rmSync(root, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
