# Colophon

**Errata House** is an original browser game by [nearbycoder](https://github.com/nearbycoder). The design, writing, Blood and JavaScript code, illustration direction, music direction, sound editing, film and tests were developed with OpenAI Codex.

## Reuse

The original software and technical documentation use the [MIT License](LICENSE). The authored story, illustrations, animation artwork, music, recordings, screenshots, trailer, printable bookmarks and other original media are available under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) to the extent that rights apply. This includes the two audio stems in [production](production). Give credit, link the license and indicate your changes. The typefaces and third-party runtime components retain their own licenses.

A sample credit for original media is “Errata House by nearbycoder, [project](https://github.com/nearbycoder/errata-house), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).”

## Art and sound

- OpenAI ImageGen produced the key art, six landscape and portrait room surrounds, the town survey and five narrative illustrations. [The art book](docs/art.md) records the prompts and the final uses. The game draws the moving characters, leaf geometry, markings, ink, shadows, particles, press and interface from paths and code.
- OpenAI Sound generated the original chamber music, foley, Editor performances and trailer narration. The footnote writes its replies. The [production notes](docs/production.md) include the assembly process and complete speech transcript.
- The gallery and moving gameplay in the trailer were captured from the game. There is no service call for generation at runtime.

## Type

All fonts are local Latin WOFF2 files from Fontsource and licensed under the SIL Open Font License 1.1. The upstream copyright statements and full terms accompany the files.

| Family | Use | Source | License |
| --- | --- | --- | --- |
| IM Fell English, regular and italic | Display type | [Igino Marini, via Fontsource 6.0.0](https://www.npmjs.com/package/@fontsource/im-fell-english/v/6.0.0) | [OFL](site/fonts/im-fell-english-LICENSE.txt) |
| Alegreya, regular, italic and bold | Body type | [The Alegreya Project Authors, via Fontsource 6.0.1](https://www.npmjs.com/package/@fontsource/alegreya/v/6.0.1) | [OFL](site/fonts/alegreya-LICENSE.txt) |
| Caveat, semibold | Marginal notes | [The Caveat Project Authors, via Fontsource 6.0.1](https://www.npmjs.com/package/@fontsource/caveat/v/6.0.1) | [OFL](site/fonts/caveat-LICENSE.txt) |

## Toolchain

[Blood 0.0.24](https://blood-lang.org/) compiled the game to WebAssembly. The [Blood runtime license](site/licenses/blood.txt) is MIT, copyright 2026 Anomaly. Its WebAssembly math implementation credits [musl](https://musl.libc.org/), copyright 2005–2020 Rich Felker and contributors, under the [MIT License](site/licenses/musl.txt).

Development and asset processing use Node.js, Playwright, axe-core, @napi-rs/canvas, FFmpeg with libx264, ImageMagick, Python, FontTools, Brotli and ReportLab. Only static web files are distributed on Pages. The tools do not run in the deployed game.
