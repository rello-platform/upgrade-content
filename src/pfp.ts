import type { SourcedText } from "./content.js";

/**
 * PathfinderPro land-and-expand words (PFP GATEWAY unit X2; MAP-LAND-EXPAND-261119 §1.3, §1.4, amendments A1/A2;
 * Platform KA 1415 ruling on a Kelly-approved source).
 *
 * Two kinds of source, one per string (see `SourcedText`):
 * - shipped: the words already render in PathfinderPro (`PathfinderPro <path>:<line> @ <sha>`);
 * - kelly: Kelly approved these exact words in the D60 mockup (`KELLY_D60` below). They are byte-equal to that
 *   artefact: no paraphrase, no punctuation fixes. A frozen copy of every approved string, with the mockup's hash, is
 *   committed at test-fixtures/pfp-d60-approved.json and checked by src/pfp.test.ts.
 *
 * TEMPLATES. A string holding `{feature}` is a template from the mockup. The consumer replaces `{feature}` with
 * `PFP_FEATURES[slug].name.text`, the feature's name as the banner prints it, and changes nothing else.
 *
 * NULL MEANS OMIT (as everywhere in this package): a null `value` leaves the sentence out of the banner; a null
 * `learnMore` hides the Learn more button. ⛔ No price anywhere.
 */

/** Kelly D60 (ANSWERS.md): the approved land-and-expand mockup, under iCloud RELLO TO BE BUILT, by the first 16 hex of its sha256. */
export const KELLY_D60 =
  "kelly: D60 · BUILD-|-WORKSTREAM/PFP-GATEWAY/mockup/land-expand/pfp-land-expand-261119.html · sha256 31a8b00489d56ae6";

/**
 * Kelly 261130 (PFP walk, item W14; K-1821): the Check Your Rate lock's button for a buyer who has never had the add-on.
 * Kelly: "on check your rate, the button should be start your free 14-day trial with a message …". The walk doc records
 * the button text as **"Start your free 14-day trial"**. Under iCloud RELLO TO BE BUILT, by the first 16 hex of the
 * walk doc's sha256 when the words were taken. Frozen copy: test-fixtures/pfp-w14-approved.json.
 */
export const KELLY_W14 =
  "kelly: K-1821 · BUILD-|-WORKSTREAM/PFP-GATEWAY/WALK-PFP-KELLY-261130.md · sha256 7d7ef449467cc6ea";

/**
 * K-1848 (PFP GATEWAY KA 1147, on a4-1148A; walk W15) — A KA RULING, NOT KELLY'S WORDS. Kelly's D60 add-on sentence with
 * its one plan word ("Rates", wrong for a Signature buyer) turned into a `{plan}` slot; no new product word is typed. The
 * source cites the D60 mockup (the sentence's own source, same path and hash) under the ruling's id. The consumer fills
 * `{plan}` with the plan words PathfinderPro already shows the same buyer. Frozen: test-fixtures/pfp-k1848-plan-slot.json.
 */
export const KELLY_K1848 =
  "kelly: K-1848 · BUILD-|-WORKSTREAM/PFP-GATEWAY/mockup/land-expand/pfp-land-expand-261119.html · sha256 31a8b00489d56ae6";

/**
 * K-1951 (PFP GATEWAY KA 1147; rulings K-1924 and K-1951) — A KA RULING, NOT KELLY'S WORDS: a lock line never names a
 * plan the buyer doesn't have. Kelly's D60 add-on sentence with its plan words (" to your Rates plan") removed; no word is
 * typed. The source cites the D60 mockup (the sentence's own source, same path and hash) under the ruling's id, the
 * K-1848 form; the ruling's sentence is kept word for word in test-fixtures/pfp-k1951-no-plan.json.
 */
export const KELLY_K1951 =
  "kelly: K-1951 · BUILD-|-WORKSTREAM/PFP-GATEWAY/mockup/land-expand/pfp-land-expand-261119.html · sha256 31a8b00489d56ae6";

// Shipped sources: the PathfinderPro repo at origin/main 23cb4758.
const P = "@ 23cb4758";
const DASH = "PathfinderPro src/app/(dashboard)/dashboard";
const ROUTE_MAP = "PathfinderPro src/lib/gateway/route-map.ts";

const kelly = (text: string): SourcedText => ({ text, source: KELLY_D60 });

/** The features PathfinderPro locks behind a plan or an add-on (MAP §1.3), in the map's order. */
export const PFP_LOCKED_FEATURE_SLUGS = [
  "call-workstation",
  "quick-quote",
  "hecm-advisor",
  "va-advisor",
  "dscr-advisor",
  "bank-statement-advisor",
  "pre-approval-letter",
  "events",
  "loan-programs",
  "exports",
  "check-your-rate",
  "refi-radar",
  "rate-widget",
  "email-signature",
] as const;

export type LockedFeatureSlug = (typeof PFP_LOCKED_FEATURE_SLUGS)[number];

export interface PfpFeatureCopy {
  /** The feature's name as the lock banner prints it: the shipped name where one renders today (MAP §1.4), else Kelly D60's. */
  readonly name: SourcedText;
  /** The one value sentence from the mockup's feature table (Kelly D60). */
  readonly value: SourcedText | null;
  /** The feature's sales page. null for every slug until its `/features/<slug>` page is live (MAP amendment A2). */
  readonly learnMore: string | null;
}

export const PFP_FEATURES = {
  "call-workstation": {
    // MAP §1.4 lists the shipped subtitle. ⚠ The D60 banner names this feature "call workstation" ("The call
    // workstation", with "The" dropped); see the X2 paste-back for the KA's call on which name the banner prints.
    name: { text: "MLO Phone Call Workstation", source: `${DASH}/scenarios/page.tsx:322 ${P}` },
    value: kelly("Run the whole phone call on one screen: the borrower's answers on the left, live rates and payments on the right."),
    learnMore: null,
  },
  "quick-quote": {
    name: { text: "Quick Quote", source: `PathfinderPro src/components/QuickQuoteMiniForm.tsx:195 ${P}` },
    value: kelly("Price a scenario in seconds while the borrower is still on the line."),
    learnMore: null,
  },
  "hecm-advisor": {
    name: { text: "HECM Advisor", source: `${DASH}/hecm-advisor/HecmWorkspace.tsx:959 ${P}` },
    value: kelly("Show a reverse-mortgage borrower what they can draw and what it costs, side by side."),
    learnMore: null,
  },
  "va-advisor": {
    name: { text: "VA Loan Cockpit", source: `${DASH}/va-advisor/page.tsx:183 ${P}` },
    value: kelly("Walk a veteran through funding fee, entitlement and payment in one view."),
    learnMore: null,
  },
  "dscr-advisor": {
    name: { text: "DSCR Advisor", source: `${DASH}/dscr-advisor/DscrWorkspace.tsx:1227 ${P}` },
    value: kelly("Qualify an investor on the property's rent instead of their tax returns."),
    learnMore: null,
  },
  "bank-statement-advisor": {
    name: { text: "Bank-Statement Advisor", source: `${DASH}/bankstatement-advisor/BankStatementWorkspace.tsx:1348 ${P}` },
    value: kelly("Turn a self-employed borrower's deposits into qualifying income."),
    learnMore: null,
  },
  "pre-approval-letter": {
    name: { text: "Pre-Approval Letter", source: `${ROUTE_MAP}:287 ${P}` },
    value: kelly("Send a branded pre-approval letter the moment a borrower qualifies, filled in from the call."),
    learnMore: null,
  },
  events: {
    name: { text: "Events", source: `${ROUTE_MAP}:289 ${P}` },
    value: kelly("Plan homebuyer events and keep every attendee in your pipeline."),
    learnMore: null,
  },
  "loan-programs": {
    name: { text: "Loan Programs", source: `${ROUTE_MAP}:294 ${P}` },
    value: kelly("Your library of loan programs, so you can match a borrower to the right one during the call."),
    learnMore: null,
  },
  exports: {
    name: { text: "Exports", source: `${ROUTE_MAP}:295 ${P}` },
    value: kelly("Send a finished file to your loan system without typing it in twice."),
    learnMore: null,
  },
  "check-your-rate": {
    name: kelly("Check Your Rate"),
    value: kelly("A page on your website where borrowers price their own loan and land in your pipeline."),
    learnMore: null,
  },
  "refi-radar": {
    name: kelly("Refi Radar"),
    value: kelly("Upload your past clients and see which ones today's rates could help."),
    learnMore: null,
  },
  "rate-widget": {
    name: kelly("Rate Widget"),
    value: kelly("Your live rates on your own website, updated whenever your lenders' sheets change."),
    learnMore: null,
  },
  "email-signature": {
    name: kelly("Email signature"),
    value: kelly("Today's rates in every email you send."),
    learnMore: null,
  },
} as const satisfies Record<LockedFeatureSlug, PfpFeatureCopy>;

/**
 * Every string PathfinderPro's lock UI shows around a locked feature, as Kelly approved them (D60). `{feature}` is
 * filled with `PFP_FEATURES[slug].name.text`.
 */
export const PFP_LOCK_COPY = {
  banner: {
    /** The banner's first sentence, by what unlocks the feature (mockup `unlockCopy()` + `banner()`: `<name> <part>.`). */
    full: kelly("{feature} is part of Full PathfinderPro."),
    addOn: kelly("{feature} is an add-on to your Rates plan."),
    /**
     * K-1848 (v0.18.0): addOn with its plan word slotted. `{plan}` is the buyer's own plan word, filled by the consumer
     * from its shipped plan labels ("Rates" / "Signature"); a plan with no word keeps addOn. Filled with "Rates" it is addOn.
     */
    addOnToPlan: { text: "{feature} is an add-on to your {plan} plan.", source: KELLY_K1848 },
    /**
     * K-1951 (v0.19.0): addOn with no plan named, for a buyer whose plan has no word (PathfinderPro's gateway-cyr). A lock
     * line never names a plan the buyer doesn't have.
     */
    addOnNoPlan: { text: "{feature} is an add-on.", source: KELLY_K1951 },
    rates: kelly("{feature} comes with PathfinderPro Rates."),
    /** Follows the value sentence when a preview is shown under the banner. */
    previewNote: kelly("Below is a preview."),
    /** The banner's accessible name. */
    lockedLabel: kelly("{feature} is locked"),
  },
  buttons: {
    startTrial: kelly("Start 14-day trial"),
    /** Check Your Rate's button for a buyer who has had the add-on before (a used trial, or a lapsed add-on). */
    addCheckYourRate: kelly("Add Check Your Rate"),
    /**
     * Check Your Rate's button for a buyer who has never had the add-on, so a free trial is open to them (W14, v0.17.0;
     * PathfinderPro's `offer.trial`). The consumer shows this one OR addCheckYourRate, never both.
     */
    startCheckYourRateTrial: { text: "Start your free 14-day trial", source: KELLY_W14 },
    addRefiRadar: kelly("Add Refi Radar"),
    addRates: kelly("Add Rates to your plan"),
    learnMore: kelly("Learn more"),
    /** Learn more's accessible name (its visible text plus the screen-reader-only rest). */
    learnMoreLabel: kelly("Learn more about {feature} (opens the sales page in a new tab)"),
  },
  /** The tag on a locked menu item or section, by what unlocks it. */
  tags: {
    full: kelly("Full PathfinderPro"),
    addOn: kelly("Add-on"),
    rates: kelly("PathfinderPro Rates"),
  },
  menu: {
    inFull: kelly("In Full PathfinderPro"),
    addMore: kelly("Add more"),
    /**
     * A locked item's screen-reader text, read after its visible label, when the item opens a lock or preview page
     * (X2d, v0.13.0; ruling K-824): the mockup's :832 words, from the comma on. The consumer fills `{feature}` with
     * `PFP_FEATURES[slug].name.text` and changes nothing else.
     */
    lockedOpensPreview: kelly(", locked: opens a preview of {feature}"),
  },
  /** Shown when a locked preview's input is used. */
  hint: kelly("Start your trial to price your own borrower"),
} as const satisfies Record<string, SourcedText | Record<string, SourcedText>>;

/**
 * The step ids PathfinderPro's setup-progress read uses (PathfinderPro `src/lib/gateway/setup-progress.ts:32-40 @ 4102cabd`),
 * in its order. Billing is not a step (MAP-LAND-EXPAND amendment A5).
 */
export const PFP_SETUP_STEP_IDS = [
  "lenders",
  "comp",
  "identity",
  "compliance",
  "check-your-rate",
  "test-quote",
  "rate-widget",
  "email-signature",
] as const;

export type PfpSetupStepId = (typeof PFP_SETUP_STEP_IDS)[number];

export interface PfpSetupStepCopy {
  /**
   * The step's label, present only for the two steps PathfinderPro has no shipped title for (MAP §5 LE-4b). The other
   * six steps keep the title PathfinderPro already shows; this package holds no label for them.
   */
  readonly label?: SourcedText;
  /** Where in PathfinderPro the step is done (the mockup's `where`). */
  readonly where: SourcedText | null;
  /** When the step checks off (the mockup's `rule`): it checks off by itself, never by a tick. */
  readonly rule: SourcedText | null;
}

/**
 * The Get set up card's words, as Kelly approved them (D60), keyed by the PathfinderPro read's step ids. The mockup's
 * `test-lead` step is the read's `test-quote`.
 *
 * NULLS. `identity.where` and `identity.rule` are null: the mockup's lines name "NMLS", which this package's copy rules
 * refuse (README rule 4). The consumer renders nothing in their place.
 *
 * NOT HERE. The footer's last sentence ("When all ${g.m} are done, this card goes away.") interpolates a count; this
 * package's templates hold only `{feature}`, so it is left for the PFP Gateway KA. ⛔ No price anywhere.
 */
export const PFP_SETUP_COPY = {
  title: kelly("Get set up"),
  steps: {
    lenders: {
      where: kelly("Settings › Lenders & Rate Sheets"),
      rule: kelly("Checks off when at least one lender is turned on and saved in Settings › Lenders & Rate Sheets."),
    },
    comp: {
      where: kelly("My Rates › Comp"),
      rule: kelly("Checks off when your comp is saved in My Rates for a lender you turned on."),
    },
    identity: {
      where: null,
      rule: null,
    },
    compliance: {
      where: kelly("Settings › Compliance"),
      rule: kelly("Checks off when your disclosures are saved in Settings › Compliance."),
    },
    "check-your-rate": {
      where: kelly("Check Your Rate › Setup"),
      rule: kelly("Checks off when your page is turned on and saved in Check Your Rate › Setup."),
    },
    "test-quote": {
      label: kelly("Send yourself a test quote"),
      where: kelly("Check Your Rate › your page, then Pipeline › Quotes"),
      rule: kelly("Checks off when one quote from your page is saved in Pipeline › Quotes."),
    },
    "rate-widget": {
      where: kelly("Rate Widget"),
      rule: kelly("Checks off when your widget is first seen on your website."),
    },
    "email-signature": {
      label: kelly("Add rates to your email signature"),
      where: kelly("Email Signature"),
      rule: kelly("Checks off when your signature is saved in Email Signature."),
    },
  },
  /** The card's footer, in order. */
  footer: {
    goTo: kelly("Click › to go to that spot in PathfinderPro."),
    neverTicked: kelly("A circle checks off by itself when that data is saved there; you never tick it."),
  },
} as const satisfies {
  title: SourcedText;
  steps: Record<PfpSetupStepId, PfpSetupStepCopy>;
  footer: Record<string, SourcedText>;
};

/**
 * PathfinderPro's gateway Home words (PFP GATEWAY X2c; ruling K-822; MAP-LAND-EXPAND §2), as Kelly approved them (D60):
 * the card row's name, the setup card's "steps done" and link, the rates card's title and link, the Check Your Rate
 * card's lines, and Recent Calls' empty states and chips. ⛔ No price anywhere, no figure, and no hole: words the mockup
 * draws with a count or a time ("leads this week", "sheet in …", "Next: …", the website lines that carry "shown N
 * times" / "sheet in …") are NOT here. The PFP Gateway KA has the list. (The locked-item screen-reader text is
 * `PFP_LOCK_COPY.menu.lockedOpensPreview` since v0.13.0.)
 */
export const PFP_HOME_COPY = {
  /** The card row's accessible name. */
  cardRowLabel: kelly("Your plan at a glance"),
  setup: {
    /** Follows the card's "N of M" count. */
    stepsDone: kelly("steps done"),
    seeAll: kelly("See all steps →"),
  },
  rates: {
    title: kelly("Your rates"),
    /** The link to the Rate Widget step when the widget isn't on the website yet. */
    putOnSite: kelly("Put your rates on your site →"),
  },
  cyr: {
    /** Check Your Rate on with no quote yet. */
    pageLive: kelly("Your page is live. Share it to get your first quote."),
    open: kelly("Open Check Your Rate →"),
    /** Precedes the newest quote's borrower. */
    newest: kelly("Newest:"),
  },
  recentCalls: {
    /** Check Your Rate off. */
    noCalls: { title: kelly("No calls yet"), body: kelly("Borrowers who price a loan on a Check Your Rate page land here as calls you can work.") },
    /** Check Your Rate on, no quote yet. */
    noLeads: { title: kelly("No leads yet"), body: kelly("When a borrower prices a loan on your Check Your Rate page, they land here, newest first.") },
    chips: {
      fromCheckYourRate: kelly("From Check Your Rate"),
      new: kelly("New"),
    },
  },
} as const satisfies Record<string, SourcedText | Record<string, unknown>>;

/**
 * Kelly 261120 (ruling K-901, unit DEMO-1): the public PathfinderPro demo, under iCloud RELLO TO BE BUILT, by the first 16
 * hex of the unit doc's sha256 at the time of approval. Kelly: "We can simply say demo and we wont need real MLO data.
 * each page simply says demo." The unit records the word as the label "Demo" (Kelly-approved word).
 */
export const KELLY_DEMO =
  "kelly: K-901 · BUILD-|-WORKSTREAM/PFP-GATEWAY/UNIT-PUBLIC-DEMO-261120.md · sha256 7f76e44c9573fbc2";

/**
 * PathfinderPro's public demo words (PFP GATEWAY DEMO-1; K-900…K-903). One word: every demo page shows it, and the demo's
 * officer and identity slots show it or nothing. ⛔ No price, no name, no figure.
 */
export const PFP_DEMO_COPY = {
  /** The label every demo page shows (Kelly-approved). */
  label: { text: "Demo", source: KELLY_DEMO },
} as const satisfies Record<string, SourcedText>;
