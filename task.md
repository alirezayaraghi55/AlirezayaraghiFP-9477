# Tools & Calculators implementation

Approved: build all three tools together; preserve home outside one nav addition. Existing header/footer reused on tools routes. New scoped navy/light-blue/white CSS, Poppins unchanged.

Scope: /tools, /tools/investment-growth, /tools/retirement, /tools/education. Shared oRPC inflation endpoint (24h server cache; no new DB), finance pure functions + Vitest tests, reusable controls/charts, localStorage 30-day acknowledgement and input persistence, PDF export.

Decisions: educational notices omit excluded terminology; before-tax label allowed explicitly. OAS reduction included (simplified 60% of withdrawals; no account allocation card). No nominal/real toggles. Portfolio comparisons not personalized recommendations. Joint working salary offset 70% annual/12 grows 3%/yr, note visible. Joint benefits continue throughout, exact simplification note. Projection/ chart horizon = max(95 primary age, planned life expectancy converted to primary age); status/solvers only through planned horizon. Education CESG simplified rolling years, prior-grant/age16–17 warnings. Display above-slider solver values not apply. No invented portfolios above 8%. Use unpaid-shortfall test not balance clamped test.

Progress:
- [x] Reviewed all three specifications and approvals
- [x] Research public inflation endpoint and official figure sources
- [x] Finance functions/tests — 44 passing tests
- [x] API and shared components
- [x] Tool pages
- [x] Responsive tests + PDF + accessibility + home preservation
- [x] Build/lint
- [x] Original tools extension delivered

Verified: all four routes at 375/768/1280px without document overflow or browser exceptions; desktop and mobile navigation; wizard completion; 30-day acknowledgement expiry and Escape/home; malformed stored input recovery; chosen portfolio persistence; five children with mobile PDF, removal, RESP off and glide on; joint PDF with exact simplification note. All three default PDFs download with chart images; PNG compression reduces education PDF from 17 MB to about 0.6 MB. Original global stylesheet is byte-identical; homepage code diff is only the navigation item and href.

Corrections: saving-at-18 bars retained alongside first school withdrawal; age-22 carried surplus deflated at age 22 and explained; delayed-start education insight; synchronized retirement chart ages; invalid age edits hide results; shape validation accepts minimal mix records without optional descriptions. Chart series render immediately (page entrance and number transitions remain), avoiding expensive per-frame chart re-rendering.

Open acceptance item: mobile Lighthouse performance does NOT meet the requested 90+. Local production-build audits scored education 45, investment 42, retirement 39; accessibility scored 100. Heavy JS/font transfer and main-thread work remain. Production audit used a temporary loopback binding test harness because the sandbox preview proxy reserves another interface on the same fixed port. No template-managed server files were changed. Return to normal dev preview before delivery. Do not claim all acceptance criteria passed.

## Rate-control-only update
Implemented requested dropdown-only investment controls in all three calculators, including retirement What if and education Play with the numbers. Savings / GIC first at exactly 2%, Very low white/navy pill, custom last with 0–12% number input at 0.1% steps, exact popover/helper/summary copy. No return slider remains. Fixed Savings rates excluded from bands; global household/family toggle hidden when all selected mixes are Savings. Updated conservative steps, next-portfolio comparisons, and education solver matching; education default mixes unchanged. No homepage/global-style edits.

Verified: 52 unit tests pass, lint and production build pass. Browser tests at 375 and 1280px for each calculator check all nine dropdown options, Very low pill computed colors/border, actual Savings selection and persisted 2%, hidden toggle/range, custom input visibility and 0.1% step, restored market selection and persistence, no return sliders, no overflow, no browser errors. Main preview runs normally on the fixed 4200 dev port.

## Approved tools premium restyle + savings buckets
- [x] Approved tools-only scope and exact savings note; Future/Today still omitted
- [x] Snapshot home/global styles/finance/constants under /home/user/ali-style-baseline
- [x] Read visual specification and existing shared components/pages
- [x] Scoped self-hosted fonts, hero/floating tabs/modal and calculator styles
- [x] Independent educational allocator, worked example and limit tests
- [x] Dashboard savings card (joint per-person), existing PDF capture
- [x] Lint/build/unit regression and browser QA at 375/768/1280
- [x] Screenshot review, unchanged finance/disclaimers/home verification
- [x] Final delivery — website preview on port 4200 and sample retirement PDF
Decision: latest dashboard request governs placement; do not add Step 3 preview or new controls. Existing data-pdf capture will include card. Chart per-frame animation remains disabled for known performance issue; animate entrance rather than expensive chart re-renders. Prior Lighthouse performance remains an open item.

Verified this restyle: 58 tests pass; lint and production build pass (existing chunk-size warnings). /home/user/ali-premium-qa.json records all four routes and joint savings card at 375/768/1280 with no document overflow or browser errors, selected tabs visible, chart tables working, one inflation badge, worked example/ranks/popovers/exact note, acknowledgement focus/outside-click/expiry/Escape behavior, and reduced-motion styles. Automated WCAG A/AA axe checks at 1280 report zero violations for modal, landing, three calculators and joint dashboard. All three styled PDFs download; retirement PDF page 4 visually verified with both savings bars and exact note. Five-child mobile education and joint mobile retirement PDF/toggle/removal regressions pass. Finance directory, homepage component and global stylesheet are byte-identical to snapshot; constants diff is visual COLORS only. White-text gradient surfaces shaded for AA contrast. Bar entrance uses CSS scaleY with reduced-motion override.

Additional mobile axe checks: all four closed-menu routes at 375 have zero violations. Open-menu findings were fixed with native inert background management (including the app root, because Radix preserves aria-live ancestors) and a focusable group viewport. Prior inert states restore on close. A fresh preview restart was needed because the filesystem watcher served stale modules.

Final verification: /home/user/ali-premium-open-menu-axe.json records zero WCAG A/AA axe violations for all 14 investment/frequency dropdown instances tested at 375 and 1280. Escape restores trigger focus and removes inert; Home/End/Enter selection and mouse selection work on all three calculators. Return-control QA, full responsive/popup/gate/chart-table/PDF QA, five-child education and joint retirement regressions rerun successfully. Final lint/build pass; all 58 tests across six files pass. Finance, homepage and global stylesheet remain byte-identical to the restyle baseline. Earlier Lighthouse performance remains below requested 90+ and was not rerun; PDFs retain existing rasterized, untagged export behavior. No claim of complete performance or PDF accessibility acceptance.

## Approved five-page consistent navy redesign
- [x] User approves all five routes; preserve all content/images/links/contact/SEO titles
- [x] Baseline source and browser content snapshots; navy/light design direction documented
- [x] Shared navigation/footer/typography and homepage full visual redesign
- [x] Align tools landing and all calculators with global theme
- [x] Five-route 375px QA, screenshots, content preservation, calculator regression
- [x] Lint/build/tests; ready for website delivery on port 4200
No standalone savings preview. Existing savings card stays on retirement dashboard. Web styling only; no API/database/calculation changes. Prior Lighthouse performance and untagged PDF caveats remain.

Verified: /home/user/ali-sitewide-qa.json reports all five routes at 375/768/1280 without overflow, browser exceptions or automated WCAG A/AA axe violations. Homepage mobile menu/anchors/contact inputs verified. Before/after browser snapshots match all five routes exactly for main text, links, images, titles and meta descriptions. Homepage source only gains a main class; original global CSS/index.html/calculation constants and finance modules remain unchanged. Shared fonts now load globally, navy header/footer on every route; full-width homepage hero, navy experience/highlights, light about/skills/contact and matching blue card/icon/CTA treatments. Desktop/mobile homepage and tools screenshots visually reviewed. All 58 unit tests, lint, build, dropdown audits/keyboard tests, rate-control regressions, acknowledgement/gate/reduced-motion checks, joint savings allocation and PDF exports pass. Existing large-chunk warning remains; no new Lighthouse performance claim.

## Approved headline CPI distinction
Keep the navy badge styling; show live year-over-year headline CPI and observation month separately from capped projection inflation. Preserve the 1–3% cap, 2% fallback, all projection consumers and PDF assumptions. Implemented and verified.

Verification: lint/build pass; 67 unit tests across six files pass. All five routes at 375/768/1280 have no overflow, browser exceptions, or automated WCAG A/AA axe violations. Mocked 3.1% headline / 3.0% projection, negative headline / 1% floor, in-range and fallback states verified on all three calculators at 375 and 1280; popover Enter/Escape, focus restoration and open-popover axe checks pass. Results remain identical when only headline CPI changes and projection rate stays constant. All three exported PDF summaries retain 3.0% with the 3.1% fixture. Live typed API returns headlineRate, capped rate and latest observation month (2026-10-01 in this verification), not a hard-coded September value. QA: /home/user/ali-inflation-qa.json and /home/user/ali-sitewide-qa.json. Existing build chunk warning and prior Lighthouse/PDF accessibility caveats remain.

## Education upgrade (done; mortgage calculators queued)
- [x] Approved plan, acceptance fixture verified ($653 / +$240 tests pass)
- [x] Readability / touch targets / contrast (0 issues at 375/768/1280/1680, axe clean)
- [x] Education engine: per-year school cost inflation (own 3% assumption), CESG + catch-up, BC BCTESG, QC QESI, 16–17 rule, legacy `ali-education-v1` migration
- [x] Inputs, plain results, future/today's dollar view, close-the-gap cards (monthly / one-time / lower goal) with undo; methodology + sources section
- [x] Lead capture: `education_leads` table, create-only oRPC route, rate limit 5/10 min, honeypot, save-then-download PDF, no lead data in browser storage
- [ ] Email notification to alireza.yaraghi@gmail.com: BLOCKED until RESEND_API_KEY and LEAD_NOTIFICATION_FROM (verified domain) are in root .env. Until then leads save with notification_status=not_configured.
- [x] Verification: lint/build pass, 100 unit tests in 9 files. Browser flows (/home/user/ali-edu-flow*.py, ali-lead-flow.py): each gap option closes to 100% and undo restores; 2-child totals reconcile and monthly option locks children; today's view; BC/QC/catch-up change results; legacy plan keeps values; lead validation, save-failure (no download), success download, one DB row, Download again, rapid double submit = 1 row, honeypot = no row. Test leads deleted. Sitewide/premium/return-control/open-menu/inflation/interactions QA pass (education assertions updated for the new UI). Investment/retirement code identical to baseline apart from opt-in props.
- [x] Fixed: /#contact links from tools pages now scroll to the contact section after the home page renders.
- Known: no admin view of leads (DB only); build chunk-size warning; PDFs are rasterized/untagged; Lighthouse mobile ~40.
- [ ] Mortgage plan and implementation after Education (spec: /home/user/Attachments/pasted-1_h9dBKV.txt)

## Resources (approved)
- [x] Ungated Resources page, navigation, summaries, calculator links and Tools banner
- [x] Five byte-identical original PDFs and merged 13-page download in approved order; all six verified in production build
- [x] Typecheck, build and 147 tests pass. Browser QA at 375/768/901/949/950/1024/1280: grid, nav, keyboard and 44px targets, no overflow or exceptions; automated axe WCAG A/AA zero findings including mobile open nav and expanded summaries at 375/768/1280. Verified five PDF tabs, six downloads, contact CTA, Tools gate/banner and three calculator links. Report: `/home/user/ali-res-qa.json`.
- [ ] Full lint reports four pre-existing accessibility findings in the parked mortgage components (`fields.tsx`, `charts.tsx`); those files and mortgage routing are untouched. FHSA has no mortgage link until the route exists.

## Resume approved mortgage suite
- [x] Finance helpers/config, tests, form/API and shared frame; existing Payment, Affordability and Renewal pages
- [ ] Penalty, Closing Costs, Sale Proceeds, routing and FHSA link
- [ ] Build, lint, unit, browser/axe and PDF/lead verification
