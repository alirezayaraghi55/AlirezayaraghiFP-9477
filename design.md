# Ali-Reza Yaraghi — Personal portfolio

Approved revised plan: single-page web portfolio focused exclusively on financial planning, with factual employment history. No independent firm positioning or employer endorsement.

## Visual direction
Light, calm editorial design. Ivory #f8f8f2, dark forest #203e35, secondary text #5c6861, sage #dce6d7, pale border #d9ded4. Poppins body, Georgia display. Large serif headings, uppercase micro-labels, generous whitespace. Max content width 1240px, fine rules, quiet texture-free backgrounds, original portrait with all employer background removed. Soft portrait frame and small credential overlay.

## Sections and interaction
Hero, About, chronological Experience, grouped Skills, Highlights, Contact. Sticky nav with active section indicator, mobile expandable menu, smooth anchor scrolling. IntersectionObserver entrance reveals; reduced-motion support and visible keyboard focus. Email and LinkedIn supplied by profile; GitHub explicitly placeholder. Contact form opens a prefilled email draft, does not claim delivery and collects no sensitive information.

## Accuracy
PFP, QAFP, MBA; corrected McGill Graduate Diploma in Finance. Dates from résumé, conflicting ones clearly marked for confirmation. No invented projects, awards, client numbers or claims. No prohibited services or credentials. Employer names only in factual timeline, no logos. English and Persian (Farsi); Aurora, Newmarket, York Region, Ontario.

## Architecture
Web package only, page component in pages/portfolio.tsx with composition in pages/index.tsx. No new database or API routes. Static images and fonts in public/. Personal Person metadata, no firm schema.

## Tools extension (approved)
New routes /tools and three calculators only. Existing home and global typography/layout preserved; add one main-nav item before contact. Tools namespace (.tools-page / .tools-dialog) uses navy #0B2545, #13315C, #1E4E8C, blue #2E6FD8, #8EC5F2, #E6F1FC, page #F4F9FF, white cards, #D9E4F2 borders, #5B6B82 muted. 16px cards, restrained shadows, Poppins headings/body, tabular numbers. 1200px max, 38/62 input/results split desktop, stacked on mobile. Recharts accessible tables, Radix slider/popover/select/dialog, Framer Motion reduced-motion-safe. Educational gate, local-only inputs, one server-cached CPI oRPC procedure, no DB. Full details/approved exceptions captured in task.md and attached specs.

## Investment-type control update
Only return controls and their direct portfolio/scenario rules change: dropdown "Choose your investment type", with risk pill, average and swing per option; #E6F1FC summary. Savings / GIC first (2%, no swing), white/navy-bordered Very low pill. Custom rate last, number input only when selected, no return sliders. Context labels retain before/after retirement or child scope. Shared family/retirement scenario controls stay available while any market/custom mix remains; Savings / GIC itself never receives a return band. No other site or calculator design changes.

## Approved premium tools restyle
Apply only to /tools landing, three calculators, and their portaled modal/select/popover components. Plus Jakarta Sans headings/numbers (600–800), Inter body (400–600), self-hosted WOFF2. Full-width navy #071A33 → #0B2545 → #1E4E8C hero, subtle sky glow/grid, floating white tabs with royal-blue/sky active gradient. Ice #F0F9FF canvas, white 20px cards with #DCE8F5 borders and layered shadows. Navy result cards, 56px white numbers (40px mobile), icon stat tiles, blue→sky growth chart gradients, pill legends and dark tooltips. Retirement wizard track/choice states, gradient child avatars, funding ring and heatmap refinements. 38/62 sticky desktop inputs/results; stacked responsive layout and locally scrolling tabs; reduced-motion-safe fade-up and 500ms number transitions. Existing copy, formulas, defaults, acknowledgement behavior and homepage remain unchanged. Future/Today selector remains omitted.

Explicit feature exception: dashboard-only educational savings-bucket card, separate from projections. Per-person RRSP 18% income capped at supplied 2026 $33,810; TFSA $7,000/year; RRSP first at income ≥$58,000, otherwise TFSA first. Rounded navy/blue/sky stacked bars, ranked gradient badges, Why popovers and exact approved educational note. Whole-dollar display reconciles $90,000 income/$2,000 monthly to $1,350/$583/$67. Include in existing dashboard PDF capture, no new wizard inputs.

Accessibility treatment: white text/icon gradient surfaces have a 40% navy overlay (unmodified brand gradient remains on sliders, charts, strips and glows). Medium–High uses royal blue #2563EB rather than #3B82F6 for white-text AA contrast. Card/number motion respects reduced motion; bars animate once with CSS compositing rather than React per-frame chart rerenders.

## Approved site-wide modern redesign (supersedes home preservation)
All five pages now share the same navy/royal-blue/sky palette and self-hosted Plus Jakarta Sans / Inter typography. Navy #071A33/#0B2545 hero and footer, alternating navy experience/highlights and ice/white about/skills/contact sections. Homepage uses a full-bleed grid/glow hero, original portrait in a rounded blue architectural frame, floating credentials, oversized bold non-italic sans-serif headings, blue icon tiles, modern timeline panels and generous rhythm. Shared dark translucent navigation, pill contact CTA, rounded light cards and blue focus rings connect home and calculator routes. Light calculator inputs remain legible beside navy result cards; landing educational section provides a navy counterpoint. Reduced motion supported. No new pages, APIs, tables or inputs.

User condition: preserve all existing text, images, links, contact details and SEO titles exactly. Preserve calculator math, defaults, notices, gate, persistence and exports. The savings card remains dashboard-only in retirement; no standalone preview. Verify every route at 375px and compare a before/after content/links/images/title/description snapshot. Baseline saved at /home/user/ali-sitewide-baseline/.

## Approved headline CPI distinction
Keep the navy badge styling; show live year-over-year headline CPI and observation month separately from capped projection inflation. Preserve the 1–3% cap, 2% fallback, all projection consumers and PDF assumptions. Implemented and verified.

Verification: lint/build pass; 67 unit tests across six files pass. All five routes at 375/768/1280 have no overflow, browser exceptions, or automated WCAG A/AA axe violations. Mocked 3.1% headline / 3.0% projection, negative headline / 1% floor, in-range and fallback states verified on all three calculators at 375 and 1280; popover Enter/Escape, focus restoration and open-popover axe checks pass. Results remain identical when only headline CPI changes and projection rate stays constant. All three exported PDF summaries retain 3.0% with the 3.1% fixture. Live typed API returns headlineRate, capped rate and latest observation month (2026-10-01 in this verification), not a hard-coded September value. QA: /home/user/ali-inflation-qa.json and /home/user/ali-sitewide-qa.json. Existing build chunk warning and prior Lighthouse/PDF accessibility caveats remain.

## Education upgrade / accessibility baseline
Approved: preserve navy/blue rounded brand. Body 16px, labels 14px, helpers minimum 13px, headings 20px+, high contrast, 44px controls. Education has its own 3% school-cost inflation badge (separate from CPI), a future/today's-dollar toggle, a one-sentence coverage summary, light 'Close the gap' cards (amount shown before applying, undo bar), and a navy lead card (name + email, privacy note, 48px inputs, 'Save and download PDF' primary + outlined 'Book a free review' link). Severe-year risk wording is passed through RiskSelector's riskNote. Mortgage calculators follow only after this work.

## Approved Resources page
Reuse the Tools navy gradient hero, text styles, pills, blue icon squares and ice canvas. Fact sheets use equal-width white rounded cards in three desktop columns, two on tablet and one on mobile; individual PDF buttons are paired and the native summary disclosure sits below them. Body text is 16px, metadata at least 13px and controls at least 44px. Resources is ungated, with static PDF links and a navy review CTA. Existing Tools styling and gate remain unchanged.

## Approved mortgage calculators
Reuse the existing Tools navy hero and educational gate. Use a rules-date badge, six horizontally scrollable sub-tabs, sticky white input cards, blue/navy result cards, and charts with table alternatives. Stack at mobile sizes and keep typography and control targets at the shared readability baseline.
