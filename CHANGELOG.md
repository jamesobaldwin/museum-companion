# Changelog

## v0.7.2 — 2026-12-27

- Select every civilization and domain Expert, including non-priority collections. Evaluate marginal collection and Rival bonus VP, known planned exhibits, held objects, and one affordable Common Pool recovery after recruitment. Preserve expedition reservations and useful exhibition objects; compare feasible payments and skip nonprofitable recruitment. Count-only and expansion Expert policies remain unchanged.
- Show a concise Recruit / Do not recruit decision with exact payment, keep detailed valuation under Help. Regression tests cover Theology and civilization Experts, distinct members, unaffordable pool objects, payments, scoring, saved progress and undo.

## v0.7.1 — 2026-12-27

- Expedition phase displays Deploy with the exact continent, slot and payment, or Do not deploy with Continue. Move unaffordable targets, budget and reward explanations into Help; keep transaction confirmation and legacy payment input. Decision logic and saved sessions are unchanged.

## v0.7.0 — 2026-12-27

- Dynamic tracked-inventory expedition planning: compare all legal placements, continent opportunities from the corrected civilization/domain matrix, marginal collection and Rival bonus VP, recurring Prestige, network control, marker availability, actual payments and remaining turns. Open new access without requiring past picks; preserve high-return final placements and one paid deployment per turn.
- Shared exact collection VP functions now inform exhibitions within Rival priority tiers, inexpensive duplicate payments, Expert recruitment, Common Pool purchases and Black Market opportunity/risk calculations. Future forecasts simulate the known planned exhibits and discount later network returns.
- Narrow regular object domain dropdowns to the three compatible domains; retain existing saved attributes for correction rather than changing them silently. No new required data entry, state migration or official rules changes. Count-only expedition planning is unchanged.
- Regression tests cover the corrected 12-civilization matrix, all collection scores, duplicate value, early Europe access with a 2-value card, subsequent America completion and Asia access, held-card coverage, late game, Headline, marker constraints, payment profitability, and compatible dropdowns.

## v0.6.7 — 2026-12-27

- Fix erroneous +1 Masterpiece Prestige for value-5 Black Market purchases, including the strategic simulation, transaction receipts and all identity-tracked hand/Common Pool exhibitions. A real market-purchase Expert reward remains intact.
- Existing sessions are not retroactively adjusted; correct any previously credited excess Prestige using the rival tracker. Count-only entries outside market purchases cannot distinguish Black Market cards.

## v0.6.6 — 2026-12-27

- Simplify evaluated Black Market decisions to “Purchase” with exact payment and a recording button, or “Skip.” Remove score, forecast and valuation breakdown from the play screen. Decision logic remains unchanged.

## v0.6.5 — 2026-12-27

- Strategic inventory mode now evaluates a selected Black Market candidate before purchase. Compare feasible payment mixes and collection/priority gains, card opportunity cost, Prestige, reputation and expedition forecast; show buy/skip reasons and payment. Spending order sets the acceptance threshold rather than compelling a purchase.
- Preserve regular exhibitions and existing savings commitments. Require re-evaluation of changed candidate information, and retain the recommendation across saves and undo. Legacy count-only and official/non-strategic flows remain unchanged.
- Test weak vs. collection-completing objects, mixed payments, forecast preservation, reputation threshold, protected exhibitions, confirmation and undo.

## v0.6.4 — 2026-12-27

- Add a central Headline popup and reset shortcut, including Expert recruitment −1 and +1 and previously tracked Archaeologists/Black Market effects. Replacing the active Headline clears its old modifiers without altering previous purchases.
- Use actual discounted or surcharged Expert price for payment, affordability, ranking and regional profitability; preserve printed cost in the display and receipt. Other Headline effects remain manually resolved on the table.
- Test legacy Headline state, replacement, discount/surcharge, Regional Expert profitability, payment, saved state and undo.

## v0.6.3 — 2026-12-27

- Show “No purchases to make” in the Common Pool phase until a purchase or own-pool exchange actually occurs, then show “All purchases resolved.” Evaluation without purchase and undo preserve the appropriate label.

## v0.6.2 — 2026-12-27

- Clarify the official Archaeologists reward timing: middle Prestige is a recurring active-turn acquisition bonus, final +3 Prestige is immediate, final +4 and control/participation VP are deferred.
- Itemize placement payments, immediate Headline and Expert Prestige, and before/after totals; show confirmation of recurring exploration Prestige and borrowed-access fee.
- Centralize reward application in engine and test tracked card payments, active vs. passive acquisitions, duplicate prevention, stacked rewards, score timing, persistence and Undo. Existing saves remain compatible.

## v0.6.1 — 2026-12-27

- Add direct, prefilled Edit and Remove buttons on every inventory card, including initial registration. Edit preserves the card identity, can correct its location, and updates the inventory-derived totals without changing score or Prestige. Removal is undoable.
- Validate starting-hand continent uniqueness on corrections and keep the updated inventory locally saved.

## v0.6.0 — 2026-12-27

- Shared cascading object-registration form and persistent exact rival inventory, including starting hand onboarding and one-time migration of existing saves.
- Automatically plan exhibitions, discards, specific payment cards, and combined card/Prestige reserves; use actual collection membership for acquisitions and spending.
- Record individual Black Market objects and both directions of Common Pool transfers; editable collection scoring estimate and inventory corrections.
- Added starting-hand, migration, combined budget, precise transfer, UI receipt, save and undo tests. Preserve official and legacy count-only paths.

## v0.5.0 — 2026-12-27

- Independent 24-card spending-priority deck (four copies of each of six permutations), drawn with the Action card immediately after rival Exploration in Strategic mode. Display the chosen order and allowances; filter disabled expansions.
- Execute each purchase once in the drawn order; apply payments/Expert effects immediately, recalculate remaining resources, and protect future deployment savings after considering the expedition step.
- Include eligible same-turn deployments in Expert forecasts when recruitment precedes deployment. Persist both decks and support undo, independent recycling, and migration of in-progress legacy turns without retroactive draws.
- Preserve official solo and non-strategic expansion flow. Added tests for each permutation, early purchases, deck lifecycle and migration.

## v0.4.0 — 2026-12-27

- Add named selection and deterministic evaluation of all eight Archaeologists and Black Market Experts in Strategic rival mode. Enter printed prices from the physical display.
- Regional Experts require strictly positive projected VP minus cost, with a budget-sensitive forecast of legal future deployments; reject purchases that would sacrifice any projected regional placements.
- Apply deployment discounts and Prestige rewards, market discounts and Prestige rewards, and regional Expert final VP automatically. Show recruitment reasons, receipts and recruited names; retain legacy collection Experts, local save, undo and official solo flows.
- Add forecasting, effects, UI and scoring regression tests. Bump all offline asset versions.

## v0.3.2 — 2026-12-25

- Revalidate the launch page online and use a versioned, consistent offline bundle.
- Bypass stale HTTP caches during service-worker installation; version HTML asset URLs; request service-worker update checks on launch/foreground.
- Add **Refresh app** with a cache-busting URL and update-ready status, without clearing the saved game or forcing a reload mid-turn.

## v0.3.1 — 2026-12-25

- Record a human archaeologist directly in the current continent cell, without a separate placement form.
- Show only the legal next spaces based on current network tier, opponent occupancy and available markers. Display completed networks and rival placements as read-only; keep the physical payment procedure, logging, save and undo unchanged.
- Show both curators' marker usage and expedition bonus totals.

## v0.3.0 — 2026-12-25

- Compact dashboard with independent player and rival summaries; tap a tile to edit in a dialog. Move priorities, expedition and market controls, activity/deck and phase guidance into dialogs.
- Remove the optional object comparison form; add one-tap exhibit values and payment-card values, and simplify Black Market category entry.
- Record purchases from the rival Common Pool, including grouped purchases, per-object Prestige fees, all payment cards, VP and masterpieces; add recorded borrowed access and unusual rival card movements.
- Track rival museum and Common Pool card counts throughout normal actions and experimental investment payments. Old saves retain their existing totals and leave new counts unknown until reconciled.
- Preserve official and strategic rival procedures, decks, local saves and undo. The investment priority-card redesign is not included in this release.

## v0.2.0 — 2026-12-25

- Optional strategic rival: commit to useful expedition networks, save toward higher tiers, and expand based on actual acquisition demand.
- Investment payment planner uses expendable reserve objects and unreserved Prestige; retains two objects for regular exhibits; shows payment receipts.
- Recruit at most one matching priority Expert per rival turn, with an affordability and priority check.
- Relevant Black Market purchases are additional exhibitions in strategic mode, including on zero-exhibition instructions.
- Preserve official baseline, original expansion variant, and saved-session behavior. Added regression tests.

## v0.1.4 — 2026-12-25

- Persistent Common Pool purchase confirmation showing purchase number, source, scoring, payment cards and Prestige transfers.
- Fix additional Prestige payments to the owner when buying from another player’s Common Pool. Previously only the fee was credited. Historical transactions are not automatically re-scored.
- Verify mixed payments, masterpieces, self-pool exchanges, undo and old-save compatibility.

## v0.1.3 — 2026-12-25

- Black Market house rule: allow an off-priority object that completes or enlarges a scoring collection (two or more qualifying objects already exhibited).
- Explicit matching-object count and eligibility feedback; preserve market costs, the one-purchase cap and zero-slot cancellation.

## v0.1.2 — 2026-12-25

- Remove the separate Action draw step; automatically reveal the instruction when entering Exhibitions.
- Resolve expedition investment first, then select any market purchase; cancel the selection without payment if the revealed instruction has no available slots.
- Maintain the exhibition allowance, discard count and deck lifecycle, and resume existing saves without a duplicate draw.

## v0.1.1 — 2026-12-25

- Prominent exhibition confirmation with recorded VP, Masterpiece Prestige, progress and remaining allowance.
- Confirmation survives reload and follows undo; Enter in the value field records the exhibition.
- Compatible with existing locally saved sessions; no scoring or house-rule changes.

## v0.1.0 — 2026-12-25

- Initial static tabletop assistant with independently selectable Normal and Advanced procedures.
- Action deck lifecycle, priority guidance, turn and session tracking, local save, JSON export/import and undo.
- Experimental Archaeologists and Black Market modules, clearly distinguished from official rules.
- Regression checks for deck composition, turn flow, edition-relevant rules, and expansion accounting.
- GitHub Pages-ready hosting and scope-limited offline cache.

Known limitations: requires the physical board game; object selection and many special card effects must be resolved at the table. Expansion variants are not publisher-approved or balanced by playtesting. Actual Apple Safari device testing is pending.
