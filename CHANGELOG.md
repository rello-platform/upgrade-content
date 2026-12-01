# Changelog

Earlier versions (v0.1.0 to v0.9.0) are described in the README's "Known nulls and choices" section and in each tag's commit.

## v0.19.0 (additive minor: an add-on banner that names no plan)

- **`PFP_LOCK_COPY.banner.addOnNoPlan`**, "{feature} is an add-on.": D60's `banner.addOn` with its plan words (" to your Rates plan") removed, for a buyer whose plan has no word (PathfinderPro's gateway-cyr: Check Your Rate off, on its lock page). **KA ruling K-1924/K-1951, not Kelly's words**: a lock line never names a plan the buyer doesn't have.
- Source `KELLY_K1951` (new export): the D60 mockup's own path and hash under the ruling's id, the K-1848 form. The ruling's sentence is not a valid source form, so it is recorded word for word in the frozen copy `test-fixtures/pfp-k1951-no-plan.json`.
- `banner.addOn` and `banner.addOnToPlan` are unchanged. The test proves the new text is the D60 sentence with exactly those words removed, names no plan, and passes the copy rules. The consumer test checks the key and `KELLY_K1951` in the installed tarball. Not tagged here: the tag is the KA's.

## v0.18.0 (additive minor: the add-on banner names the buyer's plan)

- **`PFP_LOCK_COPY.banner.addOnToPlan`**, "{feature} is an add-on to your {plan} plan.": D60's `banner.addOn` with its one plan word ("Rates", wrong for a Signature buyer) turned into a `{plan}` slot (PFP GATEWAY walk W15; **KA ruling K-1848, not Kelly's words**). The consumer fills `{plan}` with the plan words PathfinderPro already shows the same buyer (`planLabelFor`: "Rates" / "Signature"); filled with "Rates" it is `addOn` byte for byte.
- Source `KELLY_K1848` (new export): the D60 mockup's own path and hash under the ruling's id, so the existing `kelly` source form expresses "D60 + slot" without a new form. Frozen copy `test-fixtures/pfp-k1848-plan-slot.json` records the ruling, the slotted word, and the plan words' shipped source (PathfinderPro `load-guide.ts:170-174 @ 645ac3c8`).
- `banner.addOn` is unchanged. The slot test allows `{plan}` on this one key only, exactly once. The consumer test checks the key and `KELLY_K1848` in the installed tarball. Not tagged here: the tag is the KA's.

## v0.17.0 (additive minor: Check Your Rate trial button)

- **`PFP_LOCK_COPY.buttons.startCheckYourRateTrial`**, "Start your free 14-day trial": the Check Your Rate lock page's primary button for a buyer who has never had the add-on (PFP GATEWAY W14; Kelly's walk 261130; ask K-1821). Source `KELLY_W14` (new export): the walk doc `BUILD-|-WORKSTREAM/PFP-GATEWAY/WALK-PFP-KELLY-261130.md`, sha256 `7d7ef449467cc6ea…`. Frozen copy `test-fixtures/pfp-w14-approved.json`.
- `buttons.addCheckYourRate` is unchanged ("Add Check Your Rate", D60), for a buyer who has had the add-on before.
- The tests' "every Kelly string is D60's" rule now names its one exception, this key. The consumer test checks both buttons and `KELLY_W14` in the installed tarball.
- Built on v0.16.0 (#19), which is merged but not tagged: a consumer moving from v0.15.0 to v0.17.0 also gets v0.16.0's hub host (`APP_PUBLIC_HOSTS.rello` = `"hellorallyroo.com"`). Nothing renamed or removed. Not tagged here: the tag is the KA's.

## v0.16.0 (hub host)

- **`APP_PUBLIC_HOSTS.rello` is `"hellorallyroo.com"`** (was `"hellorello.app"`; PLATFORM-RENAME-RALLYROO U16), read from `PLATFORM_BRAND.domain` in `@rello-platform/slugs` so the host is not typed here. Type: `readonly rello: "hellorallyroo.com"` (was `"hellorello.app"`). Every consumer that renders `https://${APP_PUBLIC_HOSTS.rello}/...` as a link hands out the new host after it bumps to this version.
- No other export, key, source or type changes. Not tagged here: the tag and publish are the KA's after audit.

## v0.15.0 (copy: platform name)

- **The visible platform name reads `PLATFORM_BRAND.name`** (PLATFORM-RENAME-RALLYROO Phase 3; RALLYROO audit RA-51): `UPGRADE_CONTENT.rello.displayName.text` is "Rallyroo" (was "Rello") and `UPGRADE_CONTENT.rello.explainer.title.text` is "The Rallyroo Ecosystem" (was "The Rello Ecosystem"). These were the only 2 of the package's 124 display strings (44 in `UPGRADE_CONTENT`, 80 in the PathfinderPro copy) that named the platform.
- `@rello-platform/slugs` dependency `#v0.8.0` → `#v0.14.0` (the release that adds `PLATFORM_BRAND`; `APP_SLUGS` is unchanged).
- Tests: the shipped quotes still hold with the name mapped back to `PLATFORM_BRAND.legacyName`; a new walk refuses the legacy name in any rendered string of `UPGRADE_CONTENT`, with planted-string controls; `content.ts` may not type the new name by hand. The consumer test checks both strings in the installed tarball against the installed slugs.
- Same exports, keys, sources and types; only those two literal text types change. Internal names (the `rello` key and slug, `RELLO_*` exports, `rello-feature`, sources, `hellorello.app`) are unchanged.

## v0.14.1 (packaging fix)

- **`exports` gains a `default` condition** (`./dist/index.js`, the same ESM file as `import`), the form `@rello-platform/ui`, `cascade`, `billing-client` and `agent-provisioning` already use. v0.14.0 named only `import`, so a CommonJS loader could not resolve the package: PathfinderPro's reach scripts, which `tsx` runs as CommonJS, stopped with `ERR_PACKAGE_PATH_NOT_EXPORTED` ("No \"exports\" main defined") (PFP GATEWAY K-997, prompt 714).
- `import` stays first, so ESM consumers (bundlers, vitest, plain Node `import`) resolve exactly as before. No source, dist or export changed.
- The consumer test now also loads the packed tarball with plain `require` and checks the exports.

## v0.14.0 (additive minor)

- **PathfinderPro public demo word (PFP GATEWAY DEMO-1; ruling K-901):** `PFP_DEMO_COPY.label`, `"Demo"`, sourced `KELLY_DEMO` (K-901 · `UNIT-PUBLIC-DEMO-261120.md` · sha256 7f76e44c9573fbc2). Frozen copy `test-fixtures/pfp-demo-approved.json`; the word is derived from the unit doc's quoted text, never hand-typed. Both exported from the package index.
- One word only: the demo shows no name, NMLS, phone, email, company or lender name.
- Built on v0.13.0 (X2d, #14). Nothing renamed or removed; no existing string changed.

## v0.13.0 (additive minor)

- **PathfinderPro locked-item screen-reader text (PFP GATEWAY X2d; rulings K-824, K-834; prompt 608):** `PFP_LOCK_COPY.menu.lockedOpensPreview`, `", locked: opens a preview of {feature}"`, word for word from the D60 mockup's :832 line, as a `{feature}` template over `PFP_FEATURES[slug].name.text`. One string added to the frozen copy.
- **Derive rule widened by one exact hole:** `${esc(F[slug].long.replace(/^The /,""))}` now becomes `{feature}`, beside `${esc(nm)}` and `${esc(F[slug].long)}`. The three are exported as `D60_FEATURE_HOLES` from `src/pfp-d60-derive.ts` (not from the package index; it is a test helper). Near forms (another slug, another replace, no `esc`, a second hole) stay code and fail the tests.
- Nothing renamed or removed; no existing string changed.

## v0.12.0 (additive minor)

- **PathfinderPro gateway Home words (PFP GATEWAY X2c; ruling K-822; MAP-LAND-EXPAND-261119 §2):** `PFP_HOME_COPY`, 14 Kelly D60 strings added to the frozen copy:
  - the card row label;
  - setup "steps done" / "See all steps →";
  - "Your rates" / "Put your rates on your site →";
  - Check Your Rate's "Your page is live. …", "Open Check Your Rate →" and "Newest:";
  - Recent Calls' "No calls yet" / "No leads yet" with their lines;
  - the "From Check Your Rate" / "New" chips.
- Words with a count, a time or a second hole are not added (README).
- The consumer test imports `PFP_HOME_COPY`.
- Nothing renamed or removed; no existing string changed.

## v0.11.0 (additive minor)

- **PathfinderPro Get set up words (PFP GATEWAY X2b; ruling K-812; MAP-LAND-EXPAND-261119 §5 LE-4b, A5):** `PFP_SETUP_COPY` (card title, per-step `where` and `rule` lines, labels for `test-quote` and `email-signature`, two footer sentences), `PFP_SETUP_STEP_IDS`, `PfpSetupStepId`, `PfpSetupStepCopy`. Source is Kelly D60 (sha256 31a8b00489d56ae6…); 19 strings added to the frozen copy. `identity.where`/`identity.rule` are null (they name NMLS).
- The consumer test now also imports the PathfinderPro exports (v0.10.0's and these) in plain Node and under NodeNext and Bundler.
- Nothing renamed or removed; no existing string changed. Opt-in for consumers.

## v0.10.0 (additive minor)

- **Kelly-approved source (Platform KA 1415).** A string's source may now be `kelly: <decision id> · <file under iCloud RELLO TO BE BUILT> · sha256 <first 16 hex>` beside the shipped form. The words must be byte-equal to the approved artefact; a frozen copy with its hash is committed and tested. A string with neither form still fails the tests. The header rule in `src/content.ts` and README rule 1 say this.
- **`sourceForm(source)`**: `"shipped" | "kelly" | null`.
- **PathfinderPro lock words (PFP GATEWAY X2; MAP-LAND-EXPAND-261119 §1.3, §1.4, A1, A2):**
  - `PFP_FEATURES` (14 locked slugs: `name`, `value`, `learnMore: null`);
  - `PFP_LOCKED_FEATURE_SLUGS`, `LockedFeatureSlug`;
  - `PFP_LOCK_COPY` (banner frame templates, buttons, tags, menu group labels, the preview hint);
  - `KELLY_D60`.
  Source is Kelly D60 (the land-and-expand mockup, sha256 31a8b00489d56ae6…), except ten names already shipped in PathfinderPro @ 23cb4758.
- Nothing renamed or removed; no existing string changed. Opt-in for consumers.
