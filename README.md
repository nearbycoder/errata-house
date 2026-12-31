# Errata House

**You’re the footnote that got away.** In one edition the river took the Vales. In the other their house was always empty. Either way, the Editor got the keys.

[Play free](https://nearbycoder.github.io/errata-house/play/) · [Visit the book](https://nearbycoder.github.io/errata-house/) · [Watch the 56-second trailer](https://nearbycoder.github.io/errata-house/media/trailer-720.mp4) · [English captions](https://nearbycoder.github.io/errata-house/media/trailer.vtt)

[![A small ink footnote with a flying red scarf escapes a giant pencil across the folded pages of a book.](site/media/cover.webp)](https://nearbycoder.github.io/errata-house/play/)

## Open the book

Tap a seal or press **1**. The printed walkway lifts, swings over its crease and lands on the opposite side. Anything standing on that strip travels with it. Find the winged type, then leave through the arched door. The flower is optional.

Try taking **M, the flower and the door in ten turns** on the very first page. For another way across, stand on the strip before you fold. You can undo a catch, preview a landing, ask for a single safe step or slow the Redactor. Take all the time you need.

![The first printed room, with one orange fold and a gap between the two walkways.](site/media/start-01.webp)

- **The chronicle** follows twelve rooms through the library, the flood and the press. Hide in the blue margins, turn a jet back on the pencil and join both histories to restore a family to the book.
- **The Vale Press** puts the rescued letters to work. The first page pays for a permanent Dash. Later tools print bridges into earlier pages, still a pursuer, double production and protect you from a mistake.
- **The margins** hold four extra puzzles after the ending. Sixteen night proofs offer new pairs of letters and routes. Each room has its own flower, gilt target and personal best.
- **The survey** restores sixteen street names to the town map. Fill requests, automate print runs, unlock scarf colours and print a bookplate with your record. On the website, try moving the Editor’s three footnotes.

## Controls

| Action | Keyboard | Mouse and touch | Standard controller |
| --- | --- | --- | --- |
| Begin or choose | Enter | Tap a button | A or Start to begin, A to choose |
| Walk | Arrows or WASD | Tap reachable paper or swipe | Left stick or D-pad |
| Choose and fold | 1 / 2 / 3, or Q then Space | Drag or tap a seal, or use Fold | LB / RB then A |
| Preview | V | Preview or hover over a seal | LT |
| Undo | Z | Undo | B |
| Dash | X then move | Dash then a landing | X then move |
| Comma | C | Comma | Y |
| Slip / wait | E / period | Slip or Wait | RT |
| Retry | R | Retry | Start → Retry page |
| Hint / text plan | H / L | Hint → Room in words | Start → Hint → Room in words |
| Press / contents | P / B | Press / Pages | View / Start → Pages |
| Guide / mute | G / M | Guide / sound button | Start → How to play / Settings |
| Pause / back | Escape | Pause / close | Start / B |

In menus, use Tab or arrows and Enter. On a controller, move with the stick or D-pad, or advance between controls with the bumpers. A browser may need a click, tap or key before it allows audio.

Settings include captions, separate volume controls, mute, high contrast, reduced motion, low power mode, fold outlines and three pursuit settings. Losing focus pauses play. The local book is saved after moves, including the undo history, under `errata-house.book.v1`. Website secrets use `errata-house.bookmarks.v1`. With storage blocked, play still works for the current visit. If another tab writes a newer save, the old copy becomes temporary and offers to load the latest one. There is no remote generation. No accounts, cookies or player tracking. The website counts visitors, page views and play clicks anonymously.

## Run locally

The entire runtime is in [site/](site/), including the compiled WebAssembly. With Node.js 24.2 or newer, run the following from the project root.

```sh
npm run serve
```

Open [the local project page](http://127.0.0.1:4173/errata-house/) or [go straight to the game](http://127.0.0.1:4173/errata-house/play/). This uses a loopback-only server with the same project prefix as GitHub Pages. There is no bundling step. A static HTTP server that serves `site/` with the usual WebAssembly and media MIME types also works.

### Rebuild the rules

Install [Blood](https://blood-lang.org/) **0.0.28** and use a POSIX shell. The wrapper prefers `~/.blood/toolchains/v0.0.28/blood`, then `blood` on your path. Set `BLOOD_BIN` to an absolute path to select a different installation. It uses an isolated compiler store per checkout.

```sh
npm ci
npm run check
npm test
npm run test:editions
```

`npm test` runs Blood’s native tests, builds the release `wasm32-unknown-unknown` cdylib from [engine/src/](engine/src/), then tests that exact module in Node. Run `npm run build` for the Wasm alone.

### Test the browser build

```sh
npx playwright install chromium
npm run test:entrance
npm run test:browser
npm run test:site
npm run test:layout
npm run test:render
npm run test:recovery
npm run test:access
npm run test:workshop
npm run test:sound
npm run test:files
npm run test:journey
npm run test:expedition
```

The long runs play all 32 rooms from a fresh save. [QA and limitations](docs/qa.md) describes the faster checks, cross-engine runs and the difference between timed playback and solving a puzzle for the first time.

## Inside the binding

| Reference | What’s there |
| --- | --- |
| [Engine and economy](docs/engine.md) | Blood sources, collision, turn order, press rules, Wasm ABI and saves |
| [Illustrations](docs/art.md) | ImageGen prompts, art direction and final assets |
| [Production](docs/production.md) | Audio, transcripts, real gameplay capture and film assembly |
| [QA](docs/qa.md) | Test matrix, repeatable commands and limits of emulation |
| [Colophon](CREDITS.md) | Provenance, licenses and third-party notices |

The code uses the [MIT License](LICENSE). Original media use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) where rights apply. The included fonts use the SIL Open Font License. See the [credits](CREDITS.md) for details.

[Buy nearbycoder a coffee](https://buymeacoffee.com/nearbycoder)
