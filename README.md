# Museum Tabletop Companion

An independent, browser-based assistant for playing the physical *Museum* (2019) board game solo. It manages shuffled action instructions, rival priorities, turn guidance, and local session progress. Optional Archaeologists and Black Market modules are experimental house rules.

**Version:** 0.1.4 — Common Pool purchase confirmations.  
**App:** https://jamesobaldwin.github.io/museum-companion/

## Use

Open the app in Safari or another modern browser. On iPad, select Share → Add to Home Screen for quick access. Game state stays on the device, not in this repository. To migrate an existing game from a different hosting origin, export a JSON backup there and restore it at the new address.

## Develop and deploy

The static site lives in `docs/` and can be served locally with a static HTTP server. GitHub Pages publishes the `main` branch's `/docs` directory after pushes. No build or external dependencies are required.

Run the regression tests with Node.js:

```sh
node tests/engine-test.cjs
node tests/ui-flow-test.cjs
```

See [CHANGELOG.md](CHANGELOG.md) for updates. The companion is not a digital edition of Museum. No publisher artwork, card images, rulebook PDFs, or private user data are bundled. Museum and its expansions belong to their respective rights holders; this project is unofficial and unaffiliated.
