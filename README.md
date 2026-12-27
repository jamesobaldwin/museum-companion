# Museum Tabletop Companion

An independent, browser-based assistant for playing the physical *Museum* (2019) board game solo. It manages shuffled action instructions, rival priorities, turn guidance, and local session progress. Optional Archaeologists and Black Market modules are experimental house rules.

**Version:** 0.6.4 — Unified Headline tracker and Expert recruitment prices.  
**App:** https://jamesobaldwin.github.io/museum-companion/

## Use

Open the app in Safari or another modern browser. On iPad, select Share → Add to Home Screen for quick access. Game state stays on the device, not in this repository. Tap **Refresh app** in the footer to bypass stale launch-page caches without deleting saved data. Each release uses versioned assets, and the service worker checks for updates when the app returns to the foreground. To migrate an existing game from a different hosting origin, export a JSON backup there and restore it at the new address.

## Compact table dashboard

Tap **You** or **Rival** to edit their separate trackers. Priorities, expedition placement, the current Headline, market ledger, session logs, action deck, and phase guidance each open in an on-demand popup. Select the active card in **Headline** (also available from the rival reset, Experts, Expeditions and Market). Expert discounts and surcharges are automatically applied to printed Expert costs when planning purchases, comparing regional Expert profitability, and recording payment. Selecting a different Headline clears prior tracked modifiers. Other base-game effects are resolved manually. In the Expedition tracker, select a legal next placement directly in your continent cell after paying on the table; rival placements remain read-only. Only the current turn step remains expanded. Regular exhibitions can be recorded with a single value button; Common Pool payment cards can be entered by tapping values rather than typing.

In Advanced mode, during your actions, use **Buy from rival Common Pool**. Select one or more purchased object values and your payment cards. The app calculates the fee per object, additional Prestige, payment-card destination, museum VP, and masterpiece Prestige. It also updates the rival pool count. Record unusual card effects through **Rival card movement**, and borrowed archaeological access in Exploration.

New sessions automatically count rival hand, Common Pool and exhibited objects. Older sessions retain their existing totals; previously untracked museum and Common Pool counts show a dash until you reconcile the physical counts once. In Strategic mode, tap Rival inventory to register the current hand, exhibited objects and Common Pool once; existing scores and Prestige are preserved. New Strategic games begin with one starting object per continent. The shared form narrows continent → civilization → domain → printed value. Each object has a unique session ID; use Edit or Remove on any card during registration or play. Edit opens the existing fields (including location) without changing VP or Prestige; Remove deletes the entry. Undo can restore corrections. Black Market objects are recorded with their single printed collection category. Count-only sessions can still use the previous workflow.

## Strategic rival playtest (optional)

Enable **Strategic rival** when starting a new session. Existing Strategic rival sessions receive the new deck at the next rival Exploration (or immediately if still in Exploration); a turn already in its purchase/exhibition sequence finishes in its previous order. Official solo and the original expansion variant remain unchanged. This balance-test variant is not an official solo rule:
- After rival Exploration, jointly draw an Action instruction and one card from the independent, shuffled 24-card spending-priority deck: four of each of the six permutations of Expedition, Experts and Black Market. The active turn sequence and explicit spending order show the result. Skip disabled expansion categories, resolve each enabled purchase once, and discard both cards at the end of the rival turn. Each deck recycles independently only when exhausted; the same ordering may occur on consecutive turns.
- Build the home expedition network first, saving for its next tier. The official Archaeologists middle Prestige space awards +1 only upon acquisition from that continent on the active curator’s own turn; final cash awards +3 immediately. Deployment receipts itemize immediate Headline and Expert bonuses, payment, and before/after Prestige; control/participation and final +4 VP are deferred to final scoring. Exploration receipts confirm the recurring +1 award. Human physical rewards remain manually tracked. Prefer Prestige specialization, then cash at the final tier before either curator reaches 35 VP (otherwise prefer VP). Only expand to an already-open region or a region with at least two recorded acquisitions, and never open a network without enough markers to finish it.
- With a registered inventory, automatically reserve the exact regular exhibition candidates for the drawn Action and select specific payment objects and Prestige from the remainder. Spent cards enter the rival Common Pool in Advanced or leave play in Normal. Earlier purchases have first use of unspent resources; after the expedition step (including saving instead of deploying), protect the combined spendable object value and Prestige needed for the next deployment. Recalculate affordability and collection membership after each transaction. Legacy count-only mode retains its two-object floor and manual expendable-value entry.
- Recruit at most one Expert per own turn. Select the three available Experts by name (expansion Experts) or collection category (base game), and enter actual printed costs; the active Headline automatically modifies each price. Economic expansion Experts take precedence early; profitable regional Experts take precedence late, with lower cost and display order breaking equal ranks and benefits. Their four economic effects and regional VP are automatic; the collection estimate includes recruited collection Experts.
- Regional Experts use projected VP minus printed cost, strictly greater than zero. Forecast the current deployment if still ahead in the drawn order and up to four future rival turns, allowing one legal paid deployment per turn, two estimated Prestige income per turn and four VP progress per curator per round. Use known expendable objects only, preserve the specific planned exhibits (or the legacy two-object floor), respect occupied spaces and marker availability, and stop projections as the game approaches 50 VP. Evaluate again after subtracting the Expert payment: protect the next committed deployment in inventory mode (legacy mode rejects a candidate that reduces any region’s forecast placement count). This is a conservative house-rule forecast, not a promise of future income or a publisher rule. Expert VP counts actual entry, specialization and final placement slots (not the extra control-bonus marker).
- The rival can buy one relevant Black Market object as an extra exhibition, even if the next Action instruction permits zero regular exhibits. The original market variant still consumes a regular slot.
- For the rival Common Pool, select exact relevant purchases and automatically choose specific payment cards. For your physical Common Pool, enter candidate and payment objects when prompted; the app tracks the rival, not your entire collection. Exhibitions and discards propose exact objects. End-game collection VP and priority bonuses are estimated from the recorded inventory; gallery arrangement and other physical bonuses remain manually editable. Domain-only Black Market objects are assumed individually distinct for this estimate; verify the physical score. These are experimental balance rules, not a guarantee of equal scores.

## Develop and deploy

The static site lives in `docs/` and can be served locally with a static HTTP server. GitHub Pages publishes the `main` branch's `/docs` directory after pushes. No build or external dependencies are required.

Run the regression tests with Node.js:

```sh
node tests/engine-test.cjs
node tests/ui-flow-test.cjs
node tests/sw-test.cjs
```

See [CHANGELOG.md](CHANGELOG.md) for updates. The companion is not a digital edition of Museum. No publisher artwork, card images, rulebook PDFs, or private user data are bundled. Museum and its expansions belong to their respective rights holders; this project is unofficial and unaffiliated.
