# Museum Tabletop Companion

An independent, browser-based assistant for playing the physical *Museum* (2019) board game solo. It manages shuffled action instructions, rival priorities, turn guidance, and local session progress. Optional Archaeologists and Black Market modules are experimental house rules.

**Version:** 0.5.0 — Independent spending-priority deck and flexible purchase order.  
**App:** https://jamesobaldwin.github.io/museum-companion/

## Use

Open the app in Safari or another modern browser. On iPad, select Share → Add to Home Screen for quick access. Game state stays on the device, not in this repository. Tap **Refresh app** in the footer to bypass stale launch-page caches without deleting saved data. Each release uses versioned assets, and the service worker checks for updates when the app returns to the foreground. To migrate an existing game from a different hosting origin, export a JSON backup there and restore it at the new address.

## Compact table dashboard

Tap **You** or **Rival** to edit their separate trackers. Priorities, expedition placement and Headline, market ledger, session logs, action deck, and phase guidance each open in an on-demand popup. In the Expedition tracker, select a legal next placement directly in your continent cell after paying on the table; rival placements remain read-only. Only the current turn step remains expanded. Regular exhibitions can be recorded with a single value button; Common Pool payment cards can be entered by tapping values rather than typing.

In Advanced mode, during your actions, use **Buy from rival Common Pool**. Select one or more purchased object values and your payment cards. The app calculates the fee per object, additional Prestige, payment-card destination, museum VP, and masterpiece Prestige. It also updates the rival pool count. Record unusual card effects through **Rival card movement**, and borrowed archaeological access in Exploration.

New sessions automatically count rival hand, Common Pool and exhibited objects. Older sessions retain their existing totals; previously untracked museum and Common Pool counts show a dash until you reconcile the physical counts once. The app still tracks counts, not the identity and collection membership of each physical object.

## Strategic rival playtest (optional)

Enable **Strategic rival** when starting a new session. Existing Strategic rival sessions receive the new deck at the next rival Exploration (or immediately if still in Exploration); a turn already in its purchase/exhibition sequence finishes in its previous order. Official solo and the original expansion variant remain unchanged. This balance-test variant is not an official solo rule:
- After rival Exploration, jointly draw an Action instruction and one card from the independent, shuffled 24-card spending-priority deck: four of each of the six permutations of Expedition, Experts and Black Market. The active turn sequence and explicit spending order show the result. Skip disabled expansion categories, resolve each enabled purchase once, and discard both cards at the end of the rival turn. Each deck recycles independently only when exhausted; the same ordering may occur on consecutive turns.
- Build the home expedition network first, saving for its next tier. Prefer Prestige specialization, then cash at the final tier before either curator reaches 35 VP (otherwise prefer VP). Only expand to an already-open region or a region with at least two recorded acquisitions, and never open a network without enough markers to finish it.
- Pay with expendable reserve objects and Prestige, keeping at least two reserve objects for regular exhibitions. Enter the available expendable values by continent. The app selects the payment; spent cards enter the rival Common Pool in Advanced or leave play in Normal. Earlier purchases have first use of unspent resources; after the expedition step (including saving instead of deploying), reserve remaining Prestige up to the cost of the next planned deployment. Recalculate affordability after every purchase.
- Recruit at most one Expert per own turn. Select the three available Experts by name (expansion Experts) or collection category (base game), and enter actual printed costs. Economic expansion Experts take precedence early; profitable regional Experts take precedence late, with lower cost and display order breaking equal ranks and benefits. Their four economic effects and regional VP are automatic; base collection effects remain on the physical table.
- Regional Experts use projected VP minus printed cost, strictly greater than zero. Forecast the current deployment if still ahead in the drawn order and up to four future rival turns, allowing one legal paid deployment per turn, two estimated Prestige income per turn and four VP progress per curator per round. Use existing known expendable objects only, preserve the two-object floor, respect occupied spaces and marker availability, and stop projections as the game approaches 50 VP. Evaluate again after subtracting the Expert payment: reject a candidate that sacrifices any region's forecast placement count. This is a conservative house-rule forecast, not a promise of future income or a publisher rule. Expert VP counts actual entry, specialization and final placement slots (not the extra control-bonus marker).
- The rival can buy one relevant Black Market object as an extra exhibition, even if the next Action instruction permits zero regular exhibits. The original market variant still consumes a regular slot.
- Common Pool transactions otherwise follow the original solo procedure. This version is a first balance test, not a guarantee of equal scores.

## Develop and deploy

The static site lives in `docs/` and can be served locally with a static HTTP server. GitHub Pages publishes the `main` branch's `/docs` directory after pushes. No build or external dependencies are required.

Run the regression tests with Node.js:

```sh
node tests/engine-test.cjs
node tests/ui-flow-test.cjs
node tests/sw-test.cjs
```

See [CHANGELOG.md](CHANGELOG.md) for updates. The companion is not a digital edition of Museum. No publisher artwork, card images, rulebook PDFs, or private user data are bundled. Museum and its expansions belong to their respective rights holders; this project is unofficial and unaffiliated.
