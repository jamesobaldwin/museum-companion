# Changelog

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
