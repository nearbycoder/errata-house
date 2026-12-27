# At the bindery

## Release files

All URLs are relative to [the project root](https://nearbycoder.github.io/errata-house/).

| File | Contents |
| --- | --- |
| [play/](https://nearbycoder.github.io/errata-house/play/) | The complete free game |
| [play/game.wasm](../site/play/game.wasm) | Blood rules compiled for the browser |
| [media/cover.webp](../site/media/cover.webp) | Landscape key art, 1672 × 941 |
| [media/voice.mp3](../site/media/voice.mp3) | The Editor, “I distinctly remember deleting you.” Clean single line, about 3.6 seconds |
| [media/trailer-720.mp4](../site/media/trailer-720.mp4) | 56 seconds at 1280 × 720, 30 fps, H.264 High 3.1, BT.709, 4:2:0, AAC-LC stereo 48 kHz, front-loaded movie index |
| [media/trailer.vtt](../site/media/trailer.vtt) | Synchronized English captions, including effects |
| [media/bookmarks.pdf](../site/media/bookmarks.pdf) | Three illustrated cut-out bookmarks on one US Letter sheet |
| [media/atlas.webp](../site/media/atlas.webp) | Full town survey, 1536 × 1024 |

## The voices in the margins

The Editor has a dry, unhurried British delivery. The footnote answers in a distinctly different hand. The original script and the selected Voicecaster preset were used with the OpenAI Sound plugin. The voice was selected using the voice catalogue and preset details, then extended into spoken takes with `extend_audio`. Selected lines were cut from those takes, levelled and checked against the text after encoding. No runtime speech synthesis is used.

The first line serves the game, website and short character sample. The remaining sixteen clips live in [site/audio](../site/audio). Caption display follows the decoded performance duration and a minimum reading interval. The handwritten turn follows the spoken one. Hint lets the reader play back a page. Completed entries are collected under Pages → Read the record.

| Page | The Editor, spoken | The Footnote, written |
| --- | --- | --- |
| 1 · A Loose End | I distinctly remember deleting you. | You missed a bit. |
| 2 · Upstairs, Downstairs | Feet on the furniture. How very footnote. | Both of them, too. |
| 3 · Between the Lines | The margins are for respectable doubts. | I have several. |
| 4 · The Red Pencil | Ah. My pencil has found you. | Six legs. Hardly fair. |
| 5 · A Spill in the Hall | Wet ink. Mind your rather absorbent feet. | These are my good shoes! |
| 6 · The Corrections Desk | Please resist the temptation to blot my staff. | I gave it some thought. |
| 7 · A Narrow Escape | I had that staircase removed tomorrow. | I’ll use it yesterday. |
| 8 · The Ferryman | The river never flooded. See the second edition. | Tell that to the fish. |
| 9 · A Second Edition | There was no family. | Three pairs of boots. |
| 10 · House of Cards | Two identical letters. Must you keep both? | Ask Nell. |
| 11 · The Missing Deed | They printed a thousand maps. I printed one deed. | Yours got people lost. |
| 12 · A House in Two Halves | You can’t possibly keep both versions. | Watch the binding. |
| Margin 1 · The Spare Key | I left a key. I forget where. | I’ll ask the flowerpot. |
| Margin 2 · An Unpaid Debt | A small matter of unpaid ink. | I’m good for a drop. |
| Margin 3 · The Other Side | Turn back. There’s nothing overleaf. | Then you won’t mind if I look. |
| Margin 4 · A Proper Full Stop | That, I’m afraid, is final. | Pencil rubs out. |
| Epilogue | Ah. They’ve put me in the footnotes. | Mind the furniture. |

The trailer opens with a separate performance.

> I spent a lifetime perfecting this history. Then a footnote grew legs. Look at it. Folding the house. Stealing my letters. Putting them to work!

The second half uses the in-game Editor from pages 4, 6, 9, 11 and 12, in that order. [The VTT file](../site/media/trailer.vtt) is the complete timed transcript.

## Music and foley

OpenAI Sound generated four original instrumental scores for this game and its film. The score moves from a mischievous, plucked chamber ensemble to the darker flood and a more urgent printing rhythm.

| Recording | Use |
| --- | --- |
| [Stitches](../site/audio/stitches.mp3), 86 s | The library |
| [Undertow](../site/audio/undertow.mp3), 78 s | High water |
| [Imprint](../site/audio/imprint.mp3), 79 s | The press and marginalia |
| [Both Editions](../production/both-editions.mp3), 56 s | Original trailer score |

The night shift rotates between the three game pieces. [Orchestra](../site/play/audio.js) decodes the self-hosted MP3s, crossfades between cues and lowers the music under voice and menus. Ink, pencil and paper sessions generated with Sound were trimmed into fifteen effects. Three short taps rotate with the footfalls. A fold has separate lift and landing sounds. The ink, quill, press, book and letter sounds follow game events. Music is stereo 128 kb/s, effects are mono 64 kb/s and dialogue is mono 80 kb/s.

The production masters and paired generation data are kept out of the public package. Two compact stems for the film are in [production/](../production). All other sound in the edit comes from the shipped game. All media is pre-rendered or drawn locally. No API keys are needed to play or rebuild the edit.

## Recreate the film and gallery

The sequence uses a fixed 30 fps capture clock and real browser inputs. A keyboard run first earns the required room checkpoints. The capture tool loads those saves in separate pages, performs the camera-ready moves and records browser frames. It rejects a blocked or fatal scripted move. The timed edit contains nine sequences of gameplay and interface footage, 1,326 source frames, plus the opening woodcut, family plate and title card. [The edit](../tools/trailer.js) applies crops, camera moves, red pencil strokes, turns and titles at 1280 × 720. [The mix](../tools/trailer-mix.js) places the narration, score and individual effects in a stereo buffer before peak limiting. The submitted film measured about −17 LUFS integrated and −2 dB true peak.

Use the dependencies in the [README](../README.md) plus FFmpeg with libx264, AAC and the alimiter filter, and ImageMagick 7. Allow several gigabytes of temporary space. The playback and capture stages take time. Run from the repository root.

```sh
node tests/journey.js --paced --capture
node tools/gallery.js
node tools/capture.js
node tools/trailer-mix.js
node tools/trailer.js --proof
```

The gallery tool converts five actual frames to WebP. The capture tool records 1920 × 1080 JPEGs under `.studio/captures/film/`. The proof encode goes to `.studio/print.mp4`. Run `node tools/trailer.js` to encode to the release path, or give it integer frame numbers for individual stills. The clocks, press balance, platform rasterization and encoder versions can affect a recapture. Keep the caption track in sync if changing the edit.

## Paper gifts

[tools/bookmarks.py](../tools/bookmarks.py) uses the three portrait surrounds, the local fonts and the website’s hidden answers. It produces one 612 × 792 point PDF. Use a private Python environment and ImageMagick 7.

```sh
python3 -m venv .studio/pdf-env
.studio/pdf-env/bin/python -m pip install reportlab fonttools brotli
.studio/pdf-env/bin/python tools/bookmarks.py
```

The release uses ReportLab 5.2.0, FontTools 4.69.1, Brotli 1.2.1, Pillow 13.0.0 and ImageMagick 7.1.2-31. Keeping the original font dates and naming the PDF image resources by content made repeated builds with these tools byte-identical.

The other gift is printed on demand after binding the chronicle. [bookplate.js](../site/play/bookplate.js) draws the restored family, a line for signing by hand, the edition and the player’s bests. The 1500 × 2000 PNG is made in the browser and its local download URL is released when the reader leaves the plate.

## Static release

The main branch contains the whole project. The gh-pages branch publishes the contents of the tracked site directory at its root. Its empty `.nojekyll` file preserves the static tree. No build action, package installation, audio stem or production tool is served to players. The browser resolves scripts, styles, fonts, WebAssembly and media against the project path. Check a deployment with the [live tests](qa.md#live-checks).
