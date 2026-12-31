# How the book works

## Build

The [Blood package](../engine/package.blood) exposes the `eh_*` functions through Ffi. From the project root, `npm run build` runs the following command inside `engine/` with the isolated cache from [tools/blood](../tools/blood).

```sh
blood build errata --emit cdylib --target wasm32-unknown-unknown --release -o ../site/play/game.wasm
```

Blood 0.0.28 supplies a freestanding Wasm module. No WASI shim, JavaScript rules fallback or build server is required. [Book](../site/play/core.js) allocates memory, sends commands and decodes the view. It also holds undo snapshots and plans tap-to-walk paths on the currently printed floor. Each actual step goes through Blood, including a final safety check before an automatic walk enters danger. The animated game and website sample instantiate independent books.

## Make a room

[pages.blood](../engine/src/pages.blood) contains the twelve chronicle pages and four marginalia. [night.blood](../engine/src/night.blood) takes a second impression, reverses the paper, reflects the crease and spout directions, and resets the start, exit, letters, flower, pursuit and required folds from a table of sixteen hand-placed configurations. Display copy, street names and the letters represented by the two sorts live in [story.js](../site/play/story.js).

Each row has eleven cells. There are seven rows. Coordinates start at zero in the top left, indexed as `11 * y + x`. The text plan displays the same coordinates as columns A through K and rows 1 through 7.

| Mark | Function |
| --- | --- |
| Space, dot | Air, fixed paper |
| `a b c` | Moving paper A, B, C |
| `S D R` | Footnote start, door, pencil start |
| `1 2 *` | First and second letters, optional flower |
| `@` | Paired safe margins |
| `= +` | Overprint when Ampersand or Twin rollers is owned |

A signed hinge value encodes its position. Zero means absent. For a positive vertical crease `k`, reflect a cell to `2*k - 1 - x`. For a negative horizontal crease, reflect it to `-2*k - 1 - y`. Fixed terrain stays in the base print. Each moving strip contributes its squares exactly once, in its actual orientation. The top strip owns the occupied square. Landing outside the page or on another strip invalidates the fold. If the nozzle rides a strip its position moves too, and a direction perpendicular to the crease reverses.

[geometry.blood](../engine/src/geometry.blood) constructs the surface used for walking, carrying, pursuit, ink and the room description. [paper.js](../site/play/paper.js) caches a textured plate for each strip. [scene.js](../site/play/scene.js) projects a turning leaf around its hinge with variable height, cast shadow, reflected landing and riders. A partial drag can spring back without committing. A complete move is atomic. The display interpolates between the before and after snapshots while the game queues short input sequences.

## Turn order

[book.blood](../engine/src/book.blood) validates an action before spending a turn or charge. A walk moves one square. A Dash checks the landing two squares away. A fold carries any rider, including the Redactor. Slip swaps margins, Comma starts a stun and Wait spends a turn in place.

1. Advance the turn. Remove a pencil already in the new ink stream, then check the footnote for ink. The spout square itself is safe. Margins protect against both hazards.
2. Collect letters and flowers. If due, the pencil advances one square by breadth-first search over the new walkways. Ties consider up, right, down and left in that order. The pencil cannot enter a margin. Hiding interrupts pursuit.
3. Check the pencil for ink again and resolve contact with the footnote. An unused Exclamation can absorb a hit and stun the pencil. Comma suppresses pursuit for the following five turns.
4. Bind the page only when the footnote is at the door, has every required sort, has blotted any required pencil and has all marked folds in place. The last story room requires both versions and all three folds together.

The settings permit pursuit every two turns, every three turns or only on Wait. Some sealed rooms need extra turns for a slower pencil to reach ink. The gilt budgets for those chases adjust with the setting.

## WebAssembly interface

A Blood slice crosses the exported interface as a byte pointer and an element count. All records below are arrays of signed 32-bit words. The wrapper keeps a 64-word live record, a 64-word scratch copy and a 182-word render view. The call `eh_act(ptr, 64, action, pace)` returns 1 on success, 0 for an unavailable command or negative values for an invalid landing, exhausted Dash, overlapping paper, missing margin or exhausted Comma.

| Command number | Action |
| --- | --- |
| 0–3 | Walk up, right, down, left |
| 4–7 | Dash in the same order |
| 8–10 | Toggle fold A, B, C |
| 11–13 | Slip, Comma, Wait |

| Export | Purpose |
| --- | --- |
| `eh_open`, `eh_valid` | Check access, begin a page, validate a saved record |
| `eh_act`, `eh_view`, `eh_par` | Advance, project the render view, look up the gilt budget |
| `eh_price`, `eh_buy`, `eh_dye` | Buy tools or silk, equip a scarf |
| `eh_clock`, `eh_run` | Accrue ink, run the press, cycle automation or change the requested route |
| `eh_plate_cost`, `eh_plate` | Price and print a night proof |
| `eh_street_cost`, `eh_sign`, `eh_address` | Price and restore a street name, direct a request to its proof |

`eh_view(ptr, 64, out, 182, pace)` writes 77 paper marks, 77 collision cells, three hinges and 25 derived values. A collision cell is 0 for air, 1 for fixed, 2–4 for moving strips and 5 for overprinted bridges. See `words` and `info` in [core.js](../site/play/core.js) for the named layouts. Previews, the [text plan](../site/play/room.js) and the [one-step hint search](../site/play/reader.js) run the same exported move on spare memory. Search yields periodically to keep the UI responsive and can be cancelled. It tries ordinary moves first and then considers charged tools if needed.

## The Vale Press

[press.blood](../engine/src/press.blood) keeps printing separate from a room’s reversible moves. First clears earn five ink or seven on a two-letter page. The first flower on each page adds four. Budgeted flowers set persistent gilt marks. There is no fee for a retry, undo or a hint.

The fifteen letters in the family names each produce a drop every thirty seconds. A cleared night proof adds one worker. Twin rollers double production to a maximum of 124 ink per minute. Fractional work carries across purchases. The bottle holds 999. Catch-up is limited to two hours. The story can be solved without purchases.

| Tool | Ink | Effect |
| --- | ---: | --- |
| Dash | 5 | Jump two squares once per room |
| Comma | 12 | Hold the pencil still for five following turns |
| Ampersand | 18 | Print permanent gold bridges |
| Twin rollers | 25 | Double the press rate and add links on pages 7–10 |
| Ditto | 38 | A second Dash on each page, requires Dash |
| Exclamation | 48 | Survive a single hit each room |
| River, Damson | 60, 90 | Two more scarf dyes |

Page four opens the postbag, print runs and corresponding night proofs for already bound pages. Night plates cost 8 to 38 ink and are permanent. Each completed proof lets the player print a street name for 15 to 60 ink and direct a flower request there. A street adds colour to the survey and two maps to every later batch. All sixteen reveal the downloadable town engraving.

A batch costs ten drops. It yields one map plus one for each four story workers, one per night worker, one per gilt mark and two per printed street. That is up to 84 copies per batch. Automation spends only above a reserve of 60 or 150 ink. Delivering a requested flower sponsors three batches. The postbag then cycles among completed pages. At 120 maps there is a gold scarf and at 500 a letter from the far shore.

## Save semantics

The versioned local save holds the settings, last wall-clock sample, the book, and up to 180 undo records. Words 0–15 describe the current run. Words 16–31 hold progress and press state, and 32–63 hold the best turn count on each page. Undo restores the first sixteen words, preserving elapsed production and purchases. Winning binds the result and closes that undo chain. Open a page again to improve it.

The adapter checks the record shape, calls `eh_valid` and retains a consecutive valid tail of undo history. An unreadable save is reported at the title screen. Storage denial leaves a playable in-memory book for the current visit. The tab remembers the last serialized copy it saw. A storage event or a changed copy at write time suspends saving in the older tab and offers to reopen the current one. The marketing demo never opens the live save.
