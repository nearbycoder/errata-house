// Convert selected full-size frames from the keyboard playthrough.
import { execFileSync } from 'node:child_process'

for (const id of ['start-01', 'result-04', 'start-08', 'mid-10', 'start-12']) {
  execFileSync('magick', [
    '.studio/captures/journey/' + id + '.png',
    '-strip', '-define', 'webp:method=6', '-quality', '89',
    'site/media/' + id + '.webp'
  ])
}
