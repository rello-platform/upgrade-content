import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APP_SLUGS, PLATFORM_BRAND } from "@rello-platform/slugs";
import {
  APP_PUBLIC_HOSTS,
  GROWTH_PRODUCTS,
  PEER_STORIES,
  RELLO_APP_SLUG,
  RELLO_SITE_HOST,
  UPGRADE_CONTENT,
  assertPeerStory,
  refusedCopy,
  shippedUpgradePaths,
  type SourcedText,
  type StandaloneProductSlug,
  type UpgradeContentEntry,
} from "./index.js";

const STANDALONE = (Object.keys(GROWTH_PRODUCTS) as Array<keyof typeof GROWTH_PRODUCTS>).filter(
  (slug) => GROWTH_PRODUCTS[slug].kind === "standalone",
) as StandaloneProductSlug[];

function sourcedTexts(): Array<{ where: string; value: SourcedText }> {
  const out: Array<{ where: string; value: SourcedText }> = [];
  for (const [slug, raw] of Object.entries(UPGRADE_CONTENT)) {
    const entry = raw as UpgradeContentEntry;
    if (entry.displayName) out.push({ where: `${slug}.displayName`, value: entry.displayName });
    if (entry.tagline) out.push({ where: `${slug}.tagline`, value: entry.tagline });
    if (entry.explainer.title) out.push({ where: `${slug}.explainer.title`, value: entry.explainer.title });
    entry.explainer.points.forEach((p, i) => {
      if (p) out.push({ where: `${slug}.explainer.points[${i}]`, value: p });
    });
  }
  return out;
}

// ── Product map (moved from Rello products.ts) ───────────────────────────────

test("product map: one entry per APP_SLUGS value, none extra", () => {
  assert.deepEqual(Object.keys(GROWTH_PRODUCTS).sort(), [...APP_SLUGS].sort());
});

test("product map locks: eight standalone apps, one bundle named rello, Oven and Home Scout are Rello features", () => {
  assert.deepEqual([...STANDALONE].sort(), [
    "harvest-home", "home-ready", "home-stretch", "market-intel",
    "newsletter-studio", "open-house-hub", "pathfinder-pro", "the-drumbeat",
  ]);
  assert.equal(RELLO_APP_SLUG, "rello");
  assert.equal(GROWTH_PRODUCTS["the-oven"].kind, "rello-feature");
  assert.equal(GROWTH_PRODUCTS["home-scout"].kind, "rello-feature");
  assert.deepEqual([...GROWTH_PRODUCTS["home-ready"].includes], ["home-stretch"]);
  assert.deepEqual([...GROWTH_PRODUCTS["home-stretch"].includes], []);
});

// ── Hosts ────────────────────────────────────────────────────────────────────

test("hosts: exactly the eight standalone apps + rello, bare hostnames", () => {
  assert.deepEqual(Object.keys(APP_PUBLIC_HOSTS).sort(), [...STANDALONE, "rello"].sort());
  for (const [slug, host] of Object.entries(APP_PUBLIC_HOSTS)) {
    assert.match(host, /^[a-z0-9-]+(\.[a-z0-9-]+)+$/, `${slug}: "${host}" is not a bare hostname`);
  }
  assert.equal(APP_PUBLIC_HOSTS.rello, "hellorallyroo.com"); // RALLYROO U16: the hub's new public host, not hellorello.app
});

test("the public Rello site's host is null until Kelly answers RELLO FRONT DOOR Q1", () => {
  assert.equal(RELLO_SITE_HOST, null);
});

// ── Content ──────────────────────────────────────────────────────────────────

test("content: one entry per product-map key", () => {
  assert.deepEqual(Object.keys(UPGRADE_CONTENT).sort(), Object.keys(GROWTH_PRODUCTS).sort());
});

test("every string carries a source of the form '<Repo> <path>:<line> @ <sha>'", () => {
  const texts = sourcedTexts();
  assert.ok(texts.length > 0);
  for (const { where, value } of texts) {
    assert.ok(value.text.trim().length > 0, `${where}: empty text (use null instead)`);
    assert.match(value.source, /^[A-Za-z][\w.-]* \S+:\d+(-\d+)? @ [0-9a-f]{7,40}$/, `${where}: bad source "${value.source}"`);
  }
});

test("no quoted text holds an HTML entity (text is what renders, not source markup; GD-47)", () => {
  const withEntity = sourcedTexts()
    .filter(({ value }) => /&(?:[a-z][a-z0-9]*|#\d+|#x[0-9a-f]+);/i.test(value.text))
    .map(({ where }) => where);
  assert.deepEqual(withEntity, []);
});

test("copy rules: no string in the package breaks one (no price, no AI, no NMLS/ClearPath, no rate claim)", () => {
  const broken = sourcedTexts()
    .map(({ where, value }) => ({ where, rules: refusedCopy(value.text) }))
    .filter((r) => r.rules.length > 0);
  assert.deepEqual(broken, []);
});

test("copy rules catch each planted string (and pass clean copy)", () => {
  const planted: Array<[string, string]> = [
    ["Only $49/mo", "currency figure"],
    ["Just 49 per month", "monthly price"],
    ["Plans from 29 a month", "monthly price"],
    ["Billed per month, starting at 30", "per month with a number"],
    ["Your AI homebuying guide", "AI"],
    ["Powered by artificial intelligence", "AI"],
    ["NMLS #3146", "NMLS"],
    ["From ClearPath Utah Mortgage", "ClearPath"],
    ["Today's mortgage rates in one place", "mortgage-rate claim"],
    ["Rates from 5.99%", "mortgage-rate claim"],
  ];
  for (const [text, rule] of planted) {
    assert.ok(refusedCopy(text).includes(rule), `"${text}" should break "${rule}", got ${JSON.stringify(refusedCopy(text))}`);
  }
  for (const clean of ["Run better open houses", "Milo, your smart assistant", "a 0-100 score", "delivered by 7:45 AM", "Said hi to Aiden"]) {
    assert.deepEqual(refusedCopy(clean), [], `"${clean}" should be clean`);
  }
});

test("rello-feature and unlisted products never carry an upgrade path", () => {
  for (const slug of Object.keys(GROWTH_PRODUCTS) as Array<keyof typeof GROWTH_PRODUCTS>) {
    if (GROWTH_PRODUCTS[slug].kind === "standalone") continue;
    assert.equal((UPGRADE_CONTENT[slug] as UpgradeContentEntry).upgradePath, null, `${slug}`);
  }
});

test("upgrade paths shipped: 8 of 8 at v0.9.0, Harvest Home, Home Ready, Home Stretch, Market Intel, Newsletter Studio, Open House Hub, Pathfinder Pro and The Drumbeat (each spoke's Phase-4 PR moves this count)", () => {
  assert.equal(STANDALONE.length, 8);
  assert.deepEqual([...shippedUpgradePaths(STANDALONE)].sort(), [
    "harvest-home", "home-ready", "home-stretch", "market-intel", "newsletter-studio", "open-house-hub", "pathfinder-pro", "the-drumbeat",
  ]);
});

test("home-stretch: upgradePath is /dashboard/upgrade, the page Home Stretch's Phase-4 chrome PR ships at src/app/dashboard/upgrade/page.tsx", () => {
  // /dashboard: the agent/MLO app. /portal (the buyer's leads), /guest-mlo and the public pages are outside it.
  assert.equal(UPGRADE_CONTENT["home-stretch"].upgradePath, "/dashboard/upgrade");
});

test("home-stretch: the explainer is exactly three in-app page subtitles (leads, preferences, voice), each sourced to TheHomeStretch @ 4fa8cdb", () => {
  const explainer = UPGRADE_CONTENT["home-stretch"].explainer as UpgradeContentEntry["explainer"];
  assert.equal(explainer.title, null);
  assert.deepEqual(explainer.points, [
    { text: "Manage and track your homebuyer leads", source: "TheHomeStretch src/app/dashboard/leads/page.tsx:221 @ 4fa8cdb" },
    { text: "Control topics, frequency, and content guardrails.", source: "TheHomeStretch src/app/dashboard/settings/preferences/page.tsx:74 @ 4fa8cdb" },
    { text: "How content is written on your behalf.", source: "TheHomeStretch src/app/dashboard/settings/voice/page.tsx:50 @ 4fa8cdb" },
  ]);
});

test("home-stretch: no point quotes a public or Rello marketing page; every source is an authenticated /dashboard screen", () => {
  const points = (UPGRADE_CONTENT["home-stretch"].explainer as UpgradeContentEntry["explainer"]).points;
  for (const p of points) {
    assert.ok(p, "every home-stretch point is set");
    assert.match(p.source, /^TheHomeStretch src\/app\/dashboard\//);
    assert.doesNotMatch(p.source, /src\/app\/page\.tsx|Rello /);
    assert.deepEqual(refusedCopy(p.text), [], p.text);
  }
});

test("home-stretch: displayName and tagline are unchanged from v0.8.0", () => {
  assert.deepEqual(UPGRADE_CONTENT["home-stretch"].displayName, { text: "The Home Stretch", source: "Rello src/lib/spoke-branding.ts:42 @ 8114c16d7" });
  assert.deepEqual(UPGRADE_CONTENT["home-stretch"].tagline, { text: "Your guided path to closing day", source: "Rello src/lib/spoke-branding.ts:47 @ 8114c16d7" });
});

test("market-intel: upgradePath is /admin/upgrade, the page MI's Phase-4 chrome PR ships at src/app/(admin)/admin/upgrade/page.tsx", () => {
  // /admin: MI's owner/admin app (requireAdmin). The subscriber app ((dashboard)) and the
  // public pages are outside it: the subscriber is MI's audience, not the Rello buyer.
  assert.equal(UPGRADE_CONTENT["market-intel"].upgradePath, "/admin/upgrade");
});

test("market-intel: the explainer is exactly three in-app admin page descriptions (websites, sources, branding), each sourced to MarketIntel @ 58caff6e", () => {
  const explainer = UPGRADE_CONTENT["market-intel"].explainer as UpgradeContentEntry["explainer"];
  assert.equal(explainer.title, null);
  assert.deepEqual(explainer.points, [
    { text: "Websites scraped for articles to include in your digest.", source: "MarketIntel src/app/(admin)/admin/websites/page.tsx:19 @ 58caff6e" },
    { text: "Email addresses that send newsletters to be included in your digest.", source: "MarketIntel src/app/(admin)/admin/sources/page.tsx:19 @ 58caff6e" },
    { text: "Customize how your digest and podcast appear to subscribers.", source: "MarketIntel src/app/(admin)/admin/branding/page.tsx:83 @ 58caff6e" },
  ]);
});

test("market-intel: no point quotes a public or marketing page, a delivery time, a cadence or a vendor", () => {
  const points = (UPGRADE_CONTENT["market-intel"].explainer as UpgradeContentEntry["explainer"]).points;
  for (const p of points) {
    assert.ok(p, "every market-intel point is set");
    assert.match(p.source, /^MarketIntel src\/app\/\(admin\)\/admin\//);
    assert.doesNotMatch(p.source, /src\/app\/page\.tsx|Rello /);
    assert.doesNotMatch(p.text, /\b\d{1,2}:\d{2}\b|\bAM\b|\bPM\b|daily|weekly|ElevenLabs/i);
    assert.deepEqual(refusedCopy(p.text), [], p.text);
  }
});

test("market-intel: displayName and tagline are unchanged from v0.7.0", () => {
  assert.deepEqual(UPGRADE_CONTENT["market-intel"].displayName, { text: "Market Intel", source: "Rello src/lib/spoke-branding.ts:66 @ 8114c16d7" });
  assert.deepEqual(UPGRADE_CONTENT["market-intel"].tagline, { text: "Live market data for your sphere", source: "Rello src/lib/spoke-branding.ts:71 @ 8114c16d7" });
});

test("open-house-hub: upgradePath is /dashboard/upgrade, the page OHH's Phase-4 chrome PR ships at src/app/dashboard/upgrade/page.tsx", () => {
  // /dashboard: OHH's authenticated app is src/app/dashboard/**; the public pages (/, agent
  // subdomains, /kiosk, /f, /coop, /invitations, /pricing, /sign-in) are outside it.
  assert.equal(UPGRADE_CONTENT["open-house-hub"].upgradePath, "/dashboard/upgrade");
});

test("open-house-hub: the explainer is exactly three in-app page subtitles (events, showings, attendees), each sourced to Open-House-Hub @ 5ed705d5", () => {
  const explainer = UPGRADE_CONTENT["open-house-hub"].explainer as UpgradeContentEntry["explainer"];
  assert.equal(explainer.title, null);
  assert.deepEqual(explainer.points, [
    { text: "Manage your open house events", source: "Open-House-Hub src/app/dashboard/events/page.tsx:103 @ 5ed705d5" },
    { text: "Schedule and track private property showings for your leads.", source: "Open-House-Hub src/app/dashboard/showings/page.tsx:130 @ 5ed705d5" },
    { text: "All open house attendees across your events", source: "Open-House-Hub src/app/dashboard/attendees/page.tsx:101 @ 5ed705d5" },
  ]);
});

test("open-house-hub: no point quotes a public page, the analytics funnel, tours/SMS or a hot-lead alert", () => {
  const points = (UPGRADE_CONTENT["open-house-hub"].explainer as UpgradeContentEntry["explainer"]).points;
  for (const p of points) {
    assert.ok(p, "every open-house-hub point is set");
    assert.match(p.source, /^Open-House-Hub src\/app\/dashboard\//);
    assert.doesNotMatch(p.text, /funnel|conversion|tour|itinerary|SMS|text message|hot lead|alert/i);
    assert.deepEqual(refusedCopy(p.text), [], p.text);
  }
});

test("open-house-hub: displayName and tagline are unchanged from v0.6.0", () => {
  assert.deepEqual(UPGRADE_CONTENT["open-house-hub"].displayName, { text: "Open House Hub", source: "Rello src/lib/spoke-branding.ts:50 @ 8114c16d7" });
  assert.deepEqual(UPGRADE_CONTENT["open-house-hub"].tagline, { text: "Run better open houses", source: "Rello src/lib/spoke-branding.ts:55 @ 8114c16d7" });
});

test("rello: the six sources name where each string renders today, Rello src/components/marketing/SalesPage.tsx @ 4223795b (src/app/page.tsx no longer exists there); the platform name reads PLATFORM_BRAND.name (v0.15.0)", () => {
  const r = UPGRADE_CONTENT.rello;
  const S = "Rello src/components/marketing/SalesPage.tsx";
  assert.deepEqual(r.displayName, { text: PLATFORM_BRAND.name, source: `${S}:39 @ 4223795b` });
  assert.deepEqual(r.tagline, { text: "Powerful standalone apps that work even better together", source: `${S}:508 @ 4223795b` });
  const explainer = r.explainer as UpgradeContentEntry["explainer"];
  assert.deepEqual(explainer.title, { text: `The ${PLATFORM_BRAND.name} Ecosystem`, source: `${S}:505 @ 4223795b` });
  // The quote is intact: with the name mapped back, each text is byte-equal to the line at 4223795b.
  assert.equal(asQuotedAtSource(r.displayName.text), "Rello");
  assert.equal(asQuotedAtSource(explainer.title!.text), "The Rello Ecosystem");
  assert.deepEqual(explainer.points, [
    { text: "Visual lead scoring shows who's hot, warm, and cold at a glance.", source: `${S}:263 @ 4223795b` },
    { text: "Set up intelligent nurture sequences that adapt to each lead's behavior.", source: `${S}:283 @ 4223795b` },
    { text: "Track agent partnerships, referral leaderboards, and co-marketing campaigns.", source: `${S}:295 @ 4223795b` },
  ]);
  assert.equal(r.upgradePath, null);
});

test("home-ready: upgradePath is /dashboard/upgrade, the page HomeReady's Phase-4 chrome PR ships at src/app/dashboard/upgrade/page.tsx", () => {
  // /dashboard: HomeReady's authenticated app is src/app/dashboard/**; every lead-facing page
  // (/start, /results, /portal, /almost-home, /landing, ...) is outside it.
  assert.equal(UPGRADE_CONTENT["home-ready"].upgradePath, "/dashboard/upgrade");
});

test("home-ready: the explainer is exactly three in-app page subtitles (journeys, QR code, source ROI), each sourced to HomeReady @ f0ea99f0", () => {
  const explainer = UPGRADE_CONTENT["home-ready"].explainer as UpgradeContentEntry["explainer"];
  assert.equal(explainer.title, null);
  assert.deepEqual(explainer.points, [
    { text: "Manage automated lead nurturing sequences", source: "HomeReady src/app/dashboard/journeys/JourneysClient.tsx:259 @ f0ea99f0" },
    { text: "Share your landing page with clients to capture leads.", source: "HomeReady src/app/dashboard/qr-code/QRCodeClient.tsx:108 @ f0ea99f0" },
    { text: "Track cost and performance by acquisition channel", source: "HomeReady src/app/dashboard/mlo/source-analytics/SourceAnalyticsClient.tsx:141 @ f0ea99f0" },
  ]);
});

test("home-ready: no point quotes the public landing page, a notification no screen sends, or SMS (GD-331 class)", () => {
  const points = (UPGRADE_CONTENT["home-ready"].explainer as UpgradeContentEntry["explainer"]).points;
  for (const p of points) {
    assert.ok(p, "every home-ready point is set");
    assert.doesNotMatch(p.source, /src\/app\/page\.tsx/);
    assert.doesNotMatch(p.text, /notif|milestone|mortgage-ready|SMS|text message|who&apos;s/i);
    assert.deepEqual(refusedCopy(p.text), [], p.text);
  }
});

test("home-ready: displayName and tagline are unchanged from v0.5.0", () => {
  assert.equal(UPGRADE_CONTENT["home-ready"].displayName?.text, "Home Ready");
  assert.equal(UPGRADE_CONTENT["home-ready"].tagline?.text, "Your guided path to homeownership");
});

test("every upgradePath that is set is a root-relative path with no host, query or trailing slash", () => {
  for (const [slug, raw] of Object.entries(UPGRADE_CONTENT)) {
    const path = (raw as UpgradeContentEntry).upgradePath;
    if (path === null) continue;
    assert.match(path, /^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/, `${slug}: "${path}"`);
  }
});

// ── The Drumbeat (RELLO UPSELL Drumbeat slice 1, Platform KA 825) ────────────
// Each point is JSX text in The-Drumbeat at 3f89afc, so it renders exactly as quoted
// (JSX trims the line breaks and indentation around it; no entity in any of them).

test("the-drumbeat: upgradePath is /upgrade, the page Drumbeat's slice-1 PR ships", () => {
  assert.equal(UPGRADE_CONTENT["the-drumbeat"].upgradePath, "/upgrade");
});

test("the-drumbeat: explainer is exactly two shipped page subtitles (video, calendar), each sourced to The-Drumbeat @ 3f89afc", () => {
  const explainer = UPGRADE_CONTENT["the-drumbeat"].explainer as UpgradeContentEntry["explainer"];
  assert.equal(explainer.title, null);
  assert.deepEqual(explainer.points, [
    { text: "Record and publish video content for social media.", source: "The-Drumbeat src/app/(dashboard)/content/video/page.tsx:55 @ 3f89afc" },
    { text: "Plan and schedule content across all channels.", source: "The-Drumbeat src/app/(dashboard)/content/calendar/page.tsx:199 @ 3f89afc" },
  ]);
});

test("the-drumbeat: no explainer point promises direct mail until Drumbeat ships a job flow (PLATFORM AUDIT 82 GD-331)", () => {
  const points = (UPGRADE_CONTENT["the-drumbeat"].explainer as UpgradeContentEntry["explainer"]).points;
  assert.equal(points.length, 2);
  for (const p of points) assert.doesNotMatch(p?.text ?? "", /direct mail|\bLob\b/i);
});

test("the-drumbeat: displayName and tagline are unchanged from v0.1.0", () => {
  assert.deepEqual(UPGRADE_CONTENT["the-drumbeat"].displayName, { text: "The Drumbeat", source: "Rello src/lib/spoke-branding.ts:58 @ 8114c16d7" });
  assert.deepEqual(UPGRADE_CONTENT["the-drumbeat"].tagline, {
    text: "Marketing automation platform for mortgage and real estate professionals",
    source: "The-Drumbeat src/app/layout.tsx:49 @ 0221ccb",
  });
});

// ── Harvest Home (RELLO UPSELL Phase 4, Platform KA 871) ─────────────────────

test("harvest-home: upgradePath is /upgrade, the page Harvest Home's Phase-4 chrome PR ships at src/app/(app)/upgrade/page.tsx", () => {
  assert.equal(UPGRADE_CONTENT["harvest-home"].upgradePath, "/upgrade");
});

test("harvest-home: displayName, tagline and explainer are unchanged from v0.2.0 (no new points)", () => {
  const entry = UPGRADE_CONTENT["harvest-home"] as UpgradeContentEntry;
  assert.deepEqual(entry.displayName, { text: "Harvest Home", source: "Rello src/lib/spoke-branding.ts:74 @ 8114c16d7" });
  assert.deepEqual(entry.tagline, { text: "Turn signals into qualified leads", source: "Rello src/lib/spoke-branding.ts:79 @ 8114c16d7" });
  assert.equal(entry.explainer.title, null);
  assert.deepEqual(entry.explainer.points, [
    { text: "Lead intelligence platform — discover, score, and enrich real estate leads", source: "Harvest-Home src/app/layout.tsx:50 @ a198a63" },
  ]);
});

// ── Pathfinder Pro (RELLO UPSELL Phase 4, Platform KA 893/894) ──────────────

test("pathfinder-pro: upgradePath is /dashboard/upgrade, the page PFP's Phase-4 chrome PR ships at src/app/(dashboard)/dashboard/upgrade/page.tsx", () => {
  // /dashboard, not /upgrade: PFP's MLO app lives under /dashboard on pathfinder-pro.app (its middleware 404s /dashboard on
  // agent subdomains, and the borrower-facing routes are outside it).
  assert.equal(UPGRADE_CONTENT["pathfinder-pro"].upgradePath, "/dashboard/upgrade");
});

test("pathfinder-pro: the one explainer point is rendered screen text (the cockpit page subtitle), not the HTML metadata description", () => {
  const entry = UPGRADE_CONTENT["pathfinder-pro"] as UpgradeContentEntry;
  assert.deepEqual(entry.explainer.points, [
    { text: "MLO Phone Call Workstation", source: "PathfinderPro src/app/(dashboard)/dashboard/scenarios/page.tsx:322 @ 23b902a6" },
  ]);
});

test("pathfinder-pro: no point claims a time ('in under 5 minutes' is shown on no PFP screen, KA 894 R6)", () => {
  const entry = UPGRADE_CONTENT["pathfinder-pro"] as UpgradeContentEntry;
  for (const p of entry.explainer.points) {
    assert.doesNotMatch(p?.text ?? "", /minute|second|hour/i);
  }
});

test("pathfinder-pro: displayName and tagline are unchanged from v0.3.0 (tagline stays null: the shipped one says AI)", () => {
  const entry = UPGRADE_CONTENT["pathfinder-pro"] as UpgradeContentEntry;
  assert.deepEqual(entry.displayName, { text: "Pathfinder Pro", source: "Rello src/lib/spoke-branding.ts:82 @ 8114c16d7" });
  assert.equal(entry.tagline, null);
  assert.equal(entry.explainer.title, null);
});

test("package version is 0.16.0", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };
  assert.equal(pkg.version, "0.16.0");
});

test("exports: the ESM entry answers the import AND the default condition (a CommonJS loader resolves it)", () => {
  // v0.14.0 named only `import`, so `require` and `tsx` running a .ts script as CommonJS stopped with
  // ERR_PACKAGE_PATH_NOT_EXPORTED "No exports main defined" (PathfinderPro reach scripts, K-997). The consumer test
  // proves the packed tarball loads under `require`; this pins the map itself.
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
    exports: Record<string, Record<string, string>>;
  };
  assert.deepEqual(Object.keys(pkg.exports), ["."]);
  assert.deepEqual(pkg.exports["."], { types: "./dist/index.d.ts", import: "./dist/index.js", default: "./dist/index.js" });
  // `import` stays first, so ESM consumers resolve exactly as before.
  assert.deepEqual(Object.keys(pkg.exports["."]), ["types", "import", "default"]);
});

// ── Stories ──────────────────────────────────────────────────────────────────

test("PEER_STORIES is empty in v0.1.0", () => {
  assert.equal(PEER_STORIES.length, 0);
});

test("every published story carries a consent record", () => {
  for (const story of PEER_STORIES) assertPeerStory(story);
});

test("assertPeerStory refuses a story with no, blank or unparseable consent", () => {
  const ok = { headline: "h", body: "b", consentRecordedAt: "2026-11-09T00:00:00Z", customerTenantId: "tenant_x" };
  assert.doesNotThrow(() => assertPeerStory(ok));
  const { consentRecordedAt: _drop, ...noConsent } = ok;
  void _drop;
  assert.throws(() => assertPeerStory(noConsent), /consentRecordedAt is required/);
  assert.throws(() => assertPeerStory({ ...ok, consentRecordedAt: " " }), /consentRecordedAt is required/);
  assert.throws(() => assertPeerStory({ ...ok, consentRecordedAt: "yesterday" }), /consentRecordedAt is required/);
  assert.throws(() => assertPeerStory({ ...ok, customerTenantId: "" }), /customerTenantId is required/);
});

// ── Newsletter Studio (RELLO UPSELL Phase 4, Platform KA 922/924) ───────────
// Each point is JSX text under an in-app <h1> in Newsletter-Studio at 26c5c8ff, quoted
// verbatim (JSX trims the line breaks and indentation around it; no entity in any of them).
// v0.1.0 quoted the public landing page (src/app/page.tsx:229/235/241 @ def9ae5), whose
// claims trace to no app screen: default flows "New Leads, Active Buyers, Past Clients"
// exist only as an input placeholder, and "know which leads are hot" is Rello's data.

test("newsletter-studio: upgradePath is /dashboard/upgrade, the page NS's Phase-4 chrome PR ships at src/app/dashboard/upgrade/page.tsx", () => {
  // /dashboard, not /upgrade: NS's authenticated app is src/app/dashboard/** (its middleware sends an
  // unauthenticated /dashboard to sign-in); every lead-facing page (/unsubscribe, /preferences, /reopt-in) is outside it.
  assert.equal(UPGRADE_CONTENT["newsletter-studio"].upgradePath, "/dashboard/upgrade");
});

test("newsletter-studio: the explainer is exactly three in-app page subtitles (flows, analytics, spotlights), each sourced to Newsletter-Studio @ 26c5c8ff", () => {
  const explainer = UPGRADE_CONTENT["newsletter-studio"].explainer as UpgradeContentEntry["explainer"];
  assert.equal(explainer.title, null);
  assert.deepEqual(explainer.points, [
    { text: "Organize contacts into flows for targeted newsletters.", source: "Newsletter-Studio src/app/dashboard/flows/page.tsx:160 @ 26c5c8ff" },
    {
      text: "See how your newsletters are performing.",
      source: "Newsletter-Studio src/app/dashboard/analytics/page.tsx:223 @ 26c5c8ff",
    },
    {
      text: "Announcements, partner spotlights, and sponsored content that appear in your newsletters.",
      source: "Newsletter-Studio src/app/dashboard/announcements/page.tsx:262 @ 26c5c8ff",
    },
  ]);
});

test("newsletter-studio: no point quotes the public landing page or promises what no NS screen does (GD-331 class)", () => {
  const points = (UPGRADE_CONTENT["newsletter-studio"].explainer as UpgradeContentEntry["explainer"]).points;
  for (const p of points) {
    assert.doesNotMatch(p?.source ?? "", /src\/app\/page\.tsx/);
    assert.doesNotMatch(p?.text ?? "", /Active Buyers|Past Clients|hot and ready|market conditions|SMS|text message|postcard|direct mail/i);
  }
});

test("newsletter-studio: displayName and tagline are unchanged from v0.1.0", () => {
  assert.deepEqual(UPGRADE_CONTENT["newsletter-studio"].displayName, { text: "Newsletter Studio", source: "Rello src/lib/spoke-branding.ts:90 @ 8114c16d7" });
  assert.deepEqual(UPGRADE_CONTENT["newsletter-studio"].tagline, { text: "Nurture your sphere on autopilot", source: "Rello src/lib/spoke-branding.ts:95 @ 8114c16d7" });
});

// ── Platform name (RALLYROO rename, v0.15.0) ─────────────────────────────────

/** The old product name in any form: word, possessive, compound ("RelloCRM"), caps, or an HTML entity for its R. */
const LEGACY_NAME = /rello|&#(?:82|x52);ello/i;
/** Never-allowed spellings of the new name in visible text (Kelly: capital R only). */
const WRONG_SPELLING = /RallyRoo|RALLYROO/;

/** Every string a consumer renders from an entry: everything except `source` (provenance) and `upgradePath` (a URL path). */
function renderedStrings(content: Record<string, unknown>): Array<{ where: string; text: string }> {
  const out: Array<{ where: string; text: string }> = [];
  const walk = (v: unknown, where: string, key: string) => {
    if (key === "source" || key === "upgradePath") return;
    if (typeof v === "string") out.push({ where, text: v });
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`, ""));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, `${where}.${k}`, k);
  };
  for (const [slug, entry] of Object.entries(content)) walk(entry, slug, "");
  return out;
}

/** The text as it was quoted at its source SHA: the platform name mapped back to the legacy one. */
function asQuotedAtSource(text: string): string {
  return text.split(PLATFORM_BRAND.name).join(PLATFORM_BRAND.legacyName);
}

test("platform name: no rendered string of UPGRADE_CONTENT holds the legacy name or a wrong spelling of the new one", () => {
  const strings = renderedStrings(UPGRADE_CONTENT);
  assert.equal(strings.length, sourcedTexts().length, "the walk sees exactly the sourced texts (no other rendered string exists)");
  assert.deepEqual(strings.filter(({ text }) => LEGACY_NAME.test(text)).map(({ where, text }) => `${where}: ${text}`), []);
  assert.deepEqual(strings.filter(({ text }) => WRONG_SPELLING.test(text)).map(({ where, text }) => `${where}: ${text}`), []);
  // The two strings that name the platform carry the new name.
  assert.equal(strings.filter(({ text }) => text.includes(PLATFORM_BRAND.name)).length, 2);
});

test("platform name: the check catches the legacy name in every form, in any rendered field, and passes clean copy", () => {
  for (const bad of ["Rello", "RELLO", "The Rello Ecosystem", "Rello's tools", "RelloCRM", "a rello trial", "&#82;ello", "&#x52;ello"]) {
    assert.match(bad, LEGACY_NAME, `"${bad}" should be caught`);
  }
  for (const clean of [PLATFORM_BRAND.name, `The ${PLATFORM_BRAND.name} Ecosystem`, "Harvest Home", "Run better open houses"]) {
    assert.doesNotMatch(clean, LEGACY_NAME, `"${clean}" should be clean`);
    assert.doesNotMatch(clean, WRONG_SPELLING, `"${clean}" should be clean`);
  }
  assert.match("RallyRoo", WRONG_SPELLING);
  assert.match("RALLYROO", WRONG_SPELLING);
  // Planted in a copy of the content, in a tagline and a point, the walk finds both; in source and upgradePath it does not look.
  const planted = structuredClone(UPGRADE_CONTENT) as unknown as Record<string, { tagline: SourcedText; explainer: { points: SourcedText[] }; upgradePath: string | null }>;
  planted["harvest-home"].tagline = { text: "Part of Rello", source: "Rello src/x.ts:1 @ 1234567" };
  planted["home-ready"].explainer.points[1] = { text: "Works with RelloCRM", source: "x y:1 @ 1234567" };
  planted["the-drumbeat"].upgradePath = "/rello-upgrade";
  const caught = renderedStrings(planted).filter(({ text }) => LEGACY_NAME.test(text)).map(({ where }) => where);
  assert.deepEqual(caught, ["harvest-home.tagline.text", "home-ready.explainer.points[1].text"]);
});

test("platform name: content.ts never types the new name by hand (it reads PLATFORM_BRAND.name)", () => {
  // A string literal (quotes or backticks on one line) holding the name. Comments may name the workstream.
  const typedName = /["'`][^"'`\n]*rallyroo[^"'`\n]*["'`]/i;
  assert.match('text: "Rallyroo"', typedName);
  assert.match("title: { text: `The Rallyroo Ecosystem` }", typedName);
  const src = readFileSync(new URL("./content.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, typedName);
  assert.match(src, /PLATFORM_BRAND\.name/);
});
