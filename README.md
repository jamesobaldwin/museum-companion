# Museum Tabletop Companion

An independent, browser-based assistant for playing the physical *Museum* (2019) board game solo. It manages shuffled action instructions, rival priorities, turn guidance, and local session progress. Optional Archaeologists and Black Market modules are experimental house rules.

**Version:** 0.2.0 — Strategic rival playtest.  
**App:** https://jamesobaldwin.github.io/museum-companion/

## Use

Open the app in Safari or another modern browser. On iPad, select Share → Add to Home Screen for quick access. Game state stays on the device, not in this repository. To migrate an existing game from a different hosting origin, export a JSON backup there and restore it at the new address.

## Strategic rival playtest (optional)

Enable **Strategic rival** when starting a new session. Existing saves and the original expansion variants are unchanged. This balance-test variant is not an official solo rule:
- Build the home expedition network first, saving for its next tier. Prefer Prestige specialization, then cash at the final tier before either curator reaches 35 VP (otherwise prefer VP). Only expand to an already-open region or a region with at least two recorded acquisitions, and never open a network without enough markers to finish it.
- Pay with expendable reserve objects and Prestige, keeping at least two reserve objects for regular exhibitions. Enter the available expendable values by continent. The app selects the payment; spent cards enter the rival Common Pool in Advanced or leave play in Normal. Keep the next expedition cost in Prestige when considering Experts and market purchases.
- Recruit at most one eligible priority Expert per own turn. Enter the matching Experts and actual costs in the display; the app selects the highest affordable priority, then lowest price. Apply their printed collection effects on the physical table.
- The rival can buy one relevant Black Market object as an extra exhibition, even if the next Action instruction permits zero regular exhibits. The original market variant still consumes a regular slot.
- Common Pool transactions otherwise follow the original solo procedure. This version is a first balance test, not a guarantee of equal scores.

## Develop and deploy

The static site lives in `docs/` and can be served locally with a static HTTP server. GitHub Pages publishes the `main` branch's `/docs` directory after pushes. No build or external dependencies are required.

Run the regression tests with Node.js:

```sh
node tests/engine-test.cjs
node tests/ui-flow-test.cjs
```

See [CHANGELOG.md](CHANGELOG.md) for updates. The companion is not a digital edition of Museum. No publisher artwork, card images, rulebook PDFs, or private user data are bundled. Museum and its expansions belong to their respective rights holders; this project is unofficial and unaffiliated.
