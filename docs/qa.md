# Release checks

These tests run the local game and website at the same `/errata-house/` project path used by GitHub Pages. Every browser test starts its own loopback server on an available port and closes it afterward. See [setup and build](../README.md#run-locally) first.

## Playthrough

The normal-motion keyboard test starts with an empty browser origin. It selects **Open the book**, plays each turn, buys Dash with the first room’s ink, checks a mid-page reload, joins all three folds at the final door, checks all fifteen letters of the family names and opens the bookplate. It then opens all four marginalia and buys the sixteen night plates with earned ink. It finishes with all 32 flowers and all 32 gilt marks. It reads the ordinary local save for assertions. It never writes an unlock or sets a balance.

The accelerated expedition repeats this itinerary from scratch three times. The touch run sends real browser touch events through Chromium’s input emulation and rotates between six sizes from 320 × 568 to 768 × 1024. The controller run supplies the standard Gamepad API button state and uses the actual polling loop. The mouse run uses pointer swipes and buttons. These three runs use reduced motion.

```sh
node tests/journey.js --paced --capture
node tests/expedition.js --capture
```

[The routes](../tests/routes.json) are fixed, rehearsed solutions found with the move search. They are also used as regression fixtures. The first twelve total 283 actions. All 32 take 880. A paced keyboard replay took about 7 minutes 20 seconds through the story and about 19 minutes through all 32. This includes previews, reading time, menus and a reload. It measures a known route. Solving, undoing mistakes, exploring the press and returning to earlier pages are open-ended.

Separate play with the full set of tools found shorter paths. [The Wasm tests](../tests/book.test.js) retain a second route for each chapter after the opener. For instance, both bridge purchases plus two Dashes allow the seventh room to be gilded in 21 turns without changing the creases. The tenth can be finished with the flower in 30 turns by using the Comma and surviving a jet. A second test checks two ways to cross the opening room.

## Test matrix

| Run from the root | Coverage |
| --- | --- |
| `npm run check` | Blood type checking and lint |
| `npm test` | 11 Blood tests, release Wasm rebuild and 8 Node tests. The Wasm has no imports. Tests check carrying, reflection, actual changes in the floor, rejection of bad saves, restoration at the midpoint of each route and text plans for all 880 moves |
| `npm run test:editions` | 384 independent searches across 32 rooms, three pursuit settings and four combinations of overprinted bridges. Each route is replayed through the real Wasm and must bind with the flower within its gilt limit, without Dash, Comma or Exclamation |
| `npm run test:entrance` | All four inputs from a fresh start through the opening annotation, first fold and save |
| `npm run test:browser` | Tap, swipe, drag, cancel, tap-to-walk, stick and buttons, pause, settings, retry, hint, menu focus, first upgrade, undo after reload, storage denial, multiple tabs and blur |
| `npm run test:journey` | Complete keyboard itinerary. Add `-- --paced --capture` to record the gallery and trailer checkpoints |
| `npm run test:expedition` | Three full runs. Add `-- touch`, `-- pad` or `-- mouse` for a single path |
| `npm run test:workshop` | Survive or undo pencil and ink hits, undo a reversal, reload a loss, buy all items, restore 16 street names, download the survey, send 84 maps per run, exercise both automatic reserves, test the two-hour cap, earn gold silk, direct and deliver an order, read the archive and download the 1500 × 2000 gilt bookplate |
| `npm run test:sound` | Meter the browser’s game output, check two actual performances and a written reply, verify mute reaches digital silence, unmute and decode all 35 recordings. The controller test keeps autoplay locked for two turns, then enables sound and replays a line on demand. Add `-- --capture` to save the opening game mix locally |
| `npm run test:layout` | Measure clipping, horizontal overflow and game control overlap across 26 sizes and seven views, 182 layouts in total |
| `npm run test:render` | Open a 3× density portrait phone without Web Audio. Verify local resources, portrait art, captions and a fold. Measure canvas draw calls in normal and low power modes and ensure idle drawing stops on pause or with reduced motion |
| `npm run test:recovery` | Compare 37,440 seeded commands with their Wasm previews, including undo and save restoration. Interrupt loading, retry, block audio, lose the connection during play, earn Dash and reconnect |
| `npm run test:access` | axe-core checks on 48 views, including visible-label matching, gallery, movie, moving notes, game menus, text plan, ending, rewards and map |
| `npm run test:site` | Real desktop and touch interactions, voice play and stop labels, MP4 byte ranges and fast start, default English track and active cues at four times, modal focus, live sample isolation, all five screenshots, keyboard controls guide, draggable secrets, PDF, rotation and direct play |
| `npm run test:files` | Compare the response type and bytes of every static file except the Pages control file. Validate the served Wasm |
| `npm run test:engines` | First ride, letter, door, Dash, text plan and reload in Chromium, Firefox and WebKit. Test native trailer playback with captions, then turn them off and check that replay respects the choice |

Use `npx playwright install chromium firefox webkit` for the three-engine run. The environment variables `CHROMIUM_EXECUTABLE`, `FIREFOX_EXECUTABLE` and `WEBKIT_EXECUTABLE` allow explicit local browser launchers. Testing used Node 26.10.0, Playwright 1.66.1, Chromium 161.0.8219.4, Firefox 162.0.1 and WebKit 27.2 on Linux. The media tests require H.264 and AAC support. For WebKit on Linux these tests used local runtime libraries, GStreamer with the good plugins and libav. Run `npm run test:site -- --webkit` for the complete website test in WebKit.

The layout, access and workshop tests isolate late states using [earned checkpoints](../tests/checkpoints.js) or the relevant route. The workshop advances time to make very long catch-up intervals deterministic. The search sweep uses explicit starting combinations to test reachability independently of the shop. Those fixtures are kept outside the deployed site.

## Visual and audio review

Review covered the cover in portrait and landscape, pressed and unpressed states, moving leaves and riders, the ink reversal and impact, the names returning in the epilogue, hand lettering, map and gifts. The film was decoded end to end. Its edit, audio, subtitles and phone-sized playback were checked separately. [Production notes](production.md) explain how to reproduce the captures.

### Live checks

The commands below use the public Pages URLs and an isolated browser profile or read-only HTTP requests.

```sh
npm run test:files -- --live
npm run test:site -- --live
npm run test:site -- --live --webkit
```

### Limits

No physical phone, hardware gamepad, dedicated screen reader or human first-time playtest was used. Browser emulation and automated accessibility checks cannot establish how every device, browser or assistive technology will behave. Some browsers require a touch, click or keyboard gesture before sound is allowed in a controller-only session.
