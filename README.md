# @rello-platform/upgrade-content

The one source of product facts and shipped copy for Rello's upgrade and public surfaces. One package read by everyone, so no app keeps its own copy.

Install from a git tag (no npm registry):

```json
"@rello-platform/upgrade-content": "github:rello-platform/upgrade-content#v0.2.0"
```

ES module only: `"type": "module"`, with `"exports"` → `./dist/index.js` (types `./dist/index.d.ts`) under both the `import` and the `default` condition, the platform's usual form. Import it with `import { … } from "@rello-platform/upgrade-content"`. Plain Node, bundlers and TypeScript (`NodeNext` or `Bundler` resolution) all load it, and so does a CommonJS loader (`require`, or `tsx` running a `.ts` script as CommonJS), through Node's require of an ES module (Node ≥ 20.19 / 22.12). The consumer test proves each on every push.

## Exports

| Export | What it is | Who reads it |
|---|---|---|
| `GROWTH_PRODUCTS`, `ProductKind`, `ProductEntry`, `GrowthProductSlug`, `RELLO_APP_SLUG` | The locked product map, moved word for word from Rello `src/lib/growth/products.ts:1-69 @ 8114c16d7`. Keyed by every `APP_SLUGS` value (`satisfies Record<AppSlug, ProductEntry>`), so a new slug in `@rello-platform/slugs` is a compile error here. | Rello Growth (which re-exports it in place of its local copy, in a later Rello PR); the RELLO FRONT DOOR pages (HS); each spoke's `/upgrade` page. |
| `APP_PUBLIC_HOSTS`, `StandaloneProductSlug`, `BundleProductSlug`, `HostedProductSlug` | The host each app really serves: the `host` field of Rello's `SPOKE_BRANDING` (`src/lib/spoke-branding.ts @ 8114c16d7`) for the eight standalone apps, plus `rello: "hellorallyroo.com"` (v0.16.0; was `"hellorello.app"`). Bare hostnames; consumers build URLs. | RELLO FRONT DOOR "See plans" links (`https://<host>/pricing`); Rello (in place of `SPOKE_BRANDING.host`, in a later Rello PR). |
| `RELLO_SITE_HOST` | The public Rello site's host. `null` until Kelly answers RELLO FRONT DOOR ANSWERS Q1. A consumer renders no link while it is null and never guesses a domain. | RELLO FRONT DOOR; the spokes' `/upgrade` pages ("Learn about Rello"). |
| `UPGRADE_CONTENT`, `UpgradeContentEntry`, `SourcedText`, `ExplainerPoints` | One entry per product-map key: `displayName`, `tagline`, `explainer` (`title` + at most three `points`), `upgradePath`. | Each spoke's in-app `/upgrade` page (RELLO UPSELL Q-CS-10); RELLO FRONT DOOR product cards. |
| `shippedUpgradePaths(standalone)` | The standalone apps whose `upgradePath` is set. 0 of 8 at v0.1.0; 1 of 8 at v0.2.0 (`the-drumbeat`); 2 of 8 at v0.3.0 (`harvest-home`, `the-drumbeat`); 3 of 8 at v0.4.0 (adds `pathfinder-pro`); 4 of 8 at v0.5.0 (adds `newsletter-studio`); 8 of 8 at v0.9.0 (adds `home-ready`, `open-house-hub`, `market-intel`, `home-stretch`). | Tests; RELLO FRONT DOOR (shows "Start a Rello trial" only for these). |
| `PEER_STORIES`, `PeerStory`, `assertPeerStory` | Customer stories. Empty at v0.1.0. Each story's type requires `consentRecordedAt` and `customerTenantId`. | RELLO FRONT DOOR and the `/upgrade` pages, once a real, authorized story exists (RELLO UPSELL Q-CS-9). |
| `COPY_RULES`, `refusedCopy(text)` | The copy rules below, as code. | This package's tests; any consumer that wants to check its own strings. |
| `sourceForm(source)` | Which of the two source forms (rule 1) a `source` is: `"shipped"`, `"kelly"`, or `null` (refused). | This package's tests. |
| `PFP_FEATURES`, `PFP_LOCKED_FEATURE_SLUGS`, `LockedFeatureSlug`, `PfpFeatureCopy` (v0.10.0) | PathfinderPro's 14 locked features (MAP-LAND-EXPAND §1.3): `name`, `value` (one sentence) and `learnMore` (null for every slug until its `/features/<slug>` page is live). | PathfinderPro's lock banners and locked pages (PFP GATEWAY land-and-expand). |
| `PFP_LOCK_COPY`, `KELLY_D60` (v0.10.0) | Every string PathfinderPro's lock UI shows: the banner frame, buttons, tags, menu group labels and the preview hint. `{feature}` in a template is filled with `PFP_FEATURES[slug].name.text`. | Same. |
| `PFP_HOME_COPY` (v0.12.0) | PathfinderPro's gateway Home words: the card row's name, the setup card's "steps done" and "See all steps →", the rates card's title and link, the Check Your Rate card's lines, Recent Calls' two empty states and its chips. No count, time or hole. | PathfinderPro's gateway Home (PFP GATEWAY LE-5). |
| `PFP_LOCK_COPY.buttons.startCheckYourRateTrial`, `KELLY_W14` (v0.17.0) | Check Your Rate's button for a buyer who has never had the add-on: "Start your free 14-day trial". `addCheckYourRate` ("Add Check Your Rate") is unchanged, for a buyer who has had it. Show one or the other. | PathfinderPro's Check Your Rate lock page (PFP GATEWAY W14). |
| `PFP_DEMO_COPY` (v0.14.0) | PathfinderPro's public demo word: `label` = "Demo", shown on every demo page and in the demo's officer and identity slots. | PathfinderPro's public `/demo` (PFP GATEWAY DEMO-1). |
| `PFP_SETUP_COPY`, `PFP_SETUP_STEP_IDS`, `PfpSetupStepId`, `PfpSetupStepCopy` (v0.11.0) | PathfinderPro's Get set up card: the title, per step the `where` and `rule` ("Checks off when …") lines, a `label` for the two steps PathfinderPro has no title for (`test-quote`, `email-signature`), and the footer sentences. Keyed by the step ids of PathfinderPro's setup-progress read. | PathfinderPro's Get Started page (PFP GATEWAY LE-4b). |

## Rules

1. **No agent-written words.** Every non-null string has exactly ONE source, in one of two forms (Platform KA 1415). A string with neither fails the package's tests.
   - **Shipped:** `<Repo> <path>:<line> @ <sha>`. The string already ships in product code and is quoted byte for byte as it renders. JSX text and JSX attribute strings decode HTML entities. A JS string rendered as `{expression}` shows exactly as written, so an entity inside it renders literally and cannot be quoted decoded: that line stays `null`. A change of shipped copy happens in the product first, then is copied here with its new source.
   - **Kelly:** `kelly: <decision id> · <file under iCloud RELLO TO BE BUILT> · sha256 <first 16 hex>`. Kelly approved these exact words in that artefact. They are byte-equal to it: no paraphrase, no punctuation fixes. A frozen copy of the approved strings, with the artefact's full hash, is committed (`test-fixtures/`) and tested on every push; the artefact itself is also read and compared when its file is readable at that hash.
2. **Null means omit.** A `null` field, a `null` point, or an empty `points` means no shipped copy exists. The consumer renders nothing in its place: never a placeholder, a default sentence or a stand-in.
3. **No prices, ever.** There is no money field. Prices come only from Rello `Plan` through `GET /api/public/pricing?app=<slug>`.
4. **Copy rules** (`src/copy-rules.ts`, enforced by `src/content.test.ts` over every string). The package refuses:
   - a currency figure;
   - a monthly price, or "per month" with a number;
   - "AI" or "artificial intelligence" (Milo is a Smart Assistant);
   - NMLS;
   - the ClearPath name;
   - a mortgage-rate claim (mortgage or interest rates, APR, a percentage).

   If a shipped string breaks a rule, its field stays `null` here. The source is not edited from this package.
5. **Stories need consent.** `PEER_STORIES` holds only real, authorized outcomes. A story with no `consentRecordedAt` is a compile error and a test failure. Placeholder people are never published.
6. **upgradePath is set by each app's own PR.** It stays `null` until that app's `/upgrade` page ships (RELLO UPSELL Phase 4). The Oven and The Home Scout (`rello-feature`) and the `unlisted` slugs never get one.

## PathfinderPro lock words (v0.10.0)

Source: Kelly D60, the approved land-and-expand mockup `BUILD-|-WORKSTREAM/PFP-GATEWAY/mockup/land-expand/pfp-land-expand-261119.html` (sha256 `31a8b00489d56ae6…`), except ten feature names that already ship in PathfinderPro (MAP §1.4), which carry their shipped source at `23cb4758`. Frozen copy: `test-fixtures/pfp-d60-approved.json` (35 strings; each `text` is derived from an exact snippet of the mockup by `src/pfp-d60-derive.ts`, never typed by hand).

- `learnMore` is `null` for every slug: no `/features/<slug>` page is live (MAP amendment A2). The consumer hides Learn more.
- `call-workstation.name` is the shipped "MLO Phone Call Workstation" (the rule: shipped where MAP §1.4 lists one). The D60 banner names this feature "call workstation"; which one the banner prints is for the PFP Gateway KA.
- `closing-costs` is in the mockup's feature table but not in the map's locked list (§1.3), so it is not here.
- No price anywhere.

## PathfinderPro Get set up words (v0.11.0)

Source: Kelly D60, the same mockup and hash as the lock words. Frozen copy: 19 more strings in `test-fixtures/pfp-d60-approved.json` (54 in all), each derived from a snippet that occurs exactly once in the mockup.

- Keyed by PathfinderPro's step ids (`src/lib/gateway/setup-progress.ts:32-40 @ 4102cabd`). The mockup's `test-lead` step is the read's `test-quote`. Billing is not a step (MAP amendment A5).
- `label` exists only for `test-quote` and `email-signature`. The other six steps keep the title PathfinderPro already shows; this package holds none for them.
- `identity.where` and `identity.rule` are `null`: the mockup's lines name NMLS (rule 4). The consumer renders nothing there.
- Not here: the footer's last sentence, which interpolates a step count (templates hold only `{feature}`). It is listed for the PFP Gateway KA. (The locked-item screen-reader text came in v0.13.0, below.)

## PathfinderPro gateway Home words (v0.12.0)

Source: Kelly D60, the same mockup and hash. Frozen copy: 14 more strings (68 in all), each derived from a snippet that occurs exactly once.

- Not here, listed for the PFP Gateway KA:
  - words drawn with a count or a time: "leads this week", "sheet in …", "Next: …", and the three website/rates lines that carry "shown N times" or "sheet in …";
  - the locked-item screen-reader text at mockup :832 ("…, locked: opens a preview of …"), because its holes aren't in the form the derive rule turns into `{feature}`. v0.13.0 adds it (below).
- No filter or search words, and no "Sample data".

## PathfinderPro locked-item screen-reader text (v0.13.0)

Source: Kelly D60, the same mockup and hash. Frozen copy: 1 more string (69 in all).

- `PFP_LOCK_COPY.menu.lockedOpensPreview` = `", locked: opens a preview of {feature}"`: mockup :832 word for word, from the comma on. PathfinderPro reads it after a locked item's visible label, only for items that open a lock or preview page, and fills `{feature}` with `PFP_FEATURES[slug].name.text`.
- The derive rule (`src/pfp-d60-derive.ts`) is widened by one exact hole, `${esc(F[slug].long.replace(/^The /,""))}`, the mockup's banner name (its `long` with "The " dropped), which is the package's own name for every slug but the call workstation. `D60_FEATURE_HOLES` lists the three holes as exact strings, never a pattern; any other `${…}` stays in the text as code and fails. Templates still hold one `{feature}` and nothing else.

## PathfinderPro demo word (v0.14.0)

Source: Kelly 261120, ruling K-901 (`KELLY_DEMO`): "We can simply say demo and we wont need real MLO data. each page simply says demo." The unit doc (`BUILD-|-WORKSTREAM/PFP-GATEWAY/UNIT-PUBLIC-DEMO-261120.md`, sha256 `7f76e44c9573fbc2…`) records the word as the label "Demo" (Kelly-approved word). Frozen copy: `test-fixtures/pfp-demo-approved.json`, its text derived from the doc's quoted word.

- One word only. The demo shows no name, NMLS, phone, email, company or lender name; those slots render "Demo" or nothing.
- v0.13.0 is X2d (#14). v0.14.0 was X2e's (#13, closed unmerged), so it is free.

## PathfinderPro Check Your Rate trial button (v0.17.0)

Source: Kelly's PFP walk 261130, item W14, ask K-1821 (`KELLY_W14`): "on check your rate, the button should be start your free 14-day trial with a message …". The walk doc (`BUILD-|-WORKSTREAM/PFP-GATEWAY/WALK-PFP-KELLY-261130.md`, sha256 `7d7ef449467cc6ea…`) records the button text as **"Start your free 14-day trial"**. Frozen copy: `test-fixtures/pfp-w14-approved.json`, holding Kelly's words and the button line; the text is the quoted button text, and differs from Kelly's spoken words only by its first capital.

- A new key, `buttons.startCheckYourRateTrial`, beside `buttons.addCheckYourRate`, which keeps "Add Check Your Rate" for a buyer whose trial was used. The name joins the verb of `startTrial` to the feature of `addCheckYourRate`.
- The walk doc changes as items close. The test reads it when it is on this machine and requires both lines to still be there once each.
- Only the button. The message under it (the day-13 email, billing if it is left on) is PathfinderPro's.

## Platform name (v0.15.0)

The product's visible name is now Rallyroo (PLATFORM-RENAME-RALLYROO; Kelly 2026-11-24). Internal names stay "Rello": the `rello` key and slug, `RELLO_APP_SLUG`, `RELLO_SITE_HOST`, the `rello-feature` kind, the `@rello-platform` scope and every `source` field.

- The two strings that name the platform, `UPGRADE_CONTENT.rello.displayName.text` and `.explainer.title.text`, read `PLATFORM_BRAND.name` from `@rello-platform/slugs` (now pinned `#v0.14.0`): "Rallyroo" and "The Rallyroo Ecosystem". The name is never typed in this package.
- Rule 1 still holds for every other byte: the test maps the name back to `PLATFORM_BRAND.legacyName` and requires the shipped quote (Rello `SalesPage.tsx:39` and `:505 @ 4223795b`). The sources move to Rello's new SHA once its marketing page ships the new name.
- A test walks every rendered string of `UPGRADE_CONTENT` (everything but `source` and `upgradePath`) and refuses the old name in any form (word, possessive, compound, caps, an HTML entity) and the spellings "RallyRoo" and "RALLYROO".
- `APP_PUBLIC_HOSTS.rello` moved to `"hellorallyroo.com"` in v0.16.0 (the rename's domain phase; read from `PLATFORM_BRAND.domain`).

## Known nulls and choices at v0.9.0

- `pathfinder-pro.tagline` is `null`. The shipped tagline (Rello `spoke-branding.ts:87`) says "AI".
- `home-ready.explainer.points` (v0.6.0) are three in-app page subtitles, each JSX text under the page's `<h1>` in HomeReady at `f0ea99f0`: Journeys, QR Code and Lead Source ROI. `home-ready.upgradePath` is `"/dashboard/upgrade"`. The v0.1.0 points quoted the public landing page and are gone: `:459` renders `who&apos;s` literally (GD-47), `:465` promises a milestone notification no in-app notifier sends (`notifyHotLead` has no caller), and `:471` claims SMS sequences.
- `the-drumbeat.tagline` is the app's own description (The-Drumbeat `src/app/layout.tsx:49`). Rello's `spoke-branding.ts:63` tagline for The Drumbeat describes Market Intel.
- `the-drumbeat.explainer.points` (v0.2.0) are two page subtitles, each JSX text under the page's `<h1>` in The-Drumbeat at `3f89afc`: Video and Content Calendar. `the-drumbeat.upgradePath` is `"/upgrade"`. Left out because Drumbeat cannot do them from its UI today:
  - Video Messages: its send route answers 503.
  - Direct Mail ("Create and manage direct mail campaigns powered by Lob."): "New Job" opens the template form and no page calls `/api/direct-mail/jobs` (PLATFORM AUDIT 82 GD-331; `APP REBUILDS/DRUMBEAT/DISCOVERED/DISCOVERED-DRUMBEAT-DIRECT-MAIL-NEW-JOB-OPENS-TEMPLATE-FORM-261110.md`). It comes back once Drumbeat ships a job flow.
- `harvest-home.upgradePath` is `"/upgrade"` (v0.3.0), the page Harvest Home's RELLO UPSELL Phase-4 PR ships at `src/app/(app)/upgrade/page.tsx`. Its explainer is unchanged: the one shipped point (`src/app/layout.tsx:50`).
- `pathfinder-pro.upgradePath` is `"/dashboard/upgrade"` (v0.4.0), the page PFP's RELLO UPSELL Phase-4 PR ships at `src/app/(dashboard)/dashboard/upgrade/page.tsx` (PFP's MLO app lives under `/dashboard`). Its one point is now the cockpit page subtitle "MLO Phone Call Workstation" (`scenarios/page.tsx:322`), rendered text; v0.3.0 quoted the HTML metadata description, which no screen shows and which claimed "in under 5 minutes". Check Your Rate's subtitle is left out: no production site exists yet.
- `newsletter-studio.upgradePath` is `"/dashboard/upgrade"` (v0.5.0), the page Newsletter Studio's RELLO UPSELL Phase-4 PR ships at `src/app/dashboard/upgrade/page.tsx` (NS's authenticated app lives under `/dashboard`). Its three points are now in-app page subtitles at `26c5c8ff` (Flows `flows/page.tsx:160`, Analytics `analytics/page.tsx:223`, Spotlights & Promos `announcements/page.tsx:262`); v0.1.0 quoted the public landing page, whose claims (named default flows, "know which leads are hot") trace to no app screen.
- `open-house-hub.upgradePath` is `"/dashboard/upgrade"` (v0.7.0), the page Open House Hub's RELLO UPSELL Phase-4 PR ships at `src/app/dashboard/upgrade/page.tsx` (OHH's authenticated app lives under `/dashboard`). Its three points are in-app page subtitles at `5ed705d5` (Events `events/page.tsx:103`, Showings `showings/page.tsx:130`, Attendees `attendees/page.tsx:101`). Left out: Analytics (its conversion funnel never renders) and Tours (sharing the itinerary depends on an SMS route not proven for standalone tenants).
- `market-intel.upgradePath` is `"/admin/upgrade"` (v0.8.0), the page Market Intel's RELLO UPSELL Phase-4 PR ships at `src/app/(admin)/admin/upgrade/page.tsx` (MI's owner/admin app lives under `/admin`; its subscriber app and public pages are outside it). Its three points (v0.8.0) are admin page descriptions at `58caff6e`, each passed to `PageHeader` and rendered as text (Websites `websites/page.tsx:19`, Email Sources `sources/page.tsx:19`, Branding `branding/page.tsx:83`). They replace three points that quoted MI's public landing page (`src/app/page.tsx:207/:235`, including a "delivered by 7:45 AM" claim) and a Rello marketing page. displayName and tagline are unchanged.
- `rello` copy is unchanged at v0.7.0; its six sources now name `src/components/marketing/SalesPage.tsx @ 4223795b`, where each string renders today at the same line number (`src/app/page.tsx` no longer exists in Rello).
- `home-stretch.upgradePath` is `"/dashboard/upgrade"` (v0.9.0), the page Home Stretch's RELLO UPSELL Phase-4 PR ships at `src/app/dashboard/upgrade/page.tsx` (its agent/MLO app lives under `/dashboard`; `/portal`, `/guest-mlo` and the public pages are outside it). Its three points are in-app page subtitles at `4fa8cdb` (Leads `leads/page.tsx:221`, Preferences `settings/preferences/page.tsx:74`, Voice `settings/voice/page.tsx:50`). They replace one point that quoted a Rello marketing page no Home Stretch screen says. displayName and tagline are unchanged.
- `the-oven` and `home-scout` have no explainer points, because no short shipped copy was found.
- `arive` and `prequal-pro` (`unlisted`) have no copy.

## Develop

```sh
npm ci && npm run hooks   # wires .husky/pre-push
npm run typecheck         # src + tests
npm test
npm run compile           # dist/ is committed; the pre-push hook refuses a stale one
```

The pre-push hook runs, in order: the `tag-dist-gate` (tag pushes only), the lockfile git+ssh check, typecheck, compile and a dist/ freshness check, tests, the consumer test (`npm run test:consumer`: `npm pack`, install the tarball into a fresh project, import it by name from plain Node, then `tsc --noEmit` a TypeScript consumer under NodeNext and Bundler), and lint. Never push with `--no-verify`.

Releases are git tags (`v0.1.0`, …) pushed by the Platform KA after an audit CLEAR.
