import { icon } from '../icons.js'
import { pressed } from './core.js'
import { pages, streets, numberOf } from './story.js'

// The letter at the lever is always one that the player has actually saved.
function worker (glyph, x, y, angle, job) {
  const lift = job === 'lift'
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
    <g class="${job}">
      <path d="M-9 15 Q-6 27 -15 32 L-20 32 M7 15 Q8 25 18 30 L23 29" fill="none" stroke-width="4"/>
      <path d="${lift ? 'M-16 4Q-31 1 -25 -20M15 5Q28 -1 19 -23' : 'M-15 5L-28 1M15 3L26 -7'}" fill="none" stroke-width="4"/>
      <path d="M-16 18L-22 11V-20L-17 -25L15 -25L17 17Z" fill="#a42a15"/>
      <path d="M-17 -24H17V17H-17Z" fill="#ffe9b4"/>
      <path d="M-14 -21H14V14H-14Z" fill="none" stroke-width="1"/>
      <text fill="#12262c" stroke="none" text-anchor="middle" font-family="Fell,serif" font-size="29" x="0" y="12">${glyph}</text>
      <path d="M-13 -24C-19 -44 8 -53 13 -24Z" fill="#fff0cd"/>
      <path d="M-11 -31q5 -3 7 1M5 -32q2 -4 5 0" fill="none" stroke-width="2"/>
      <path d="M-14 -36L-22 -41H4L12 -37Z" fill="#bd351d"/>
    </g>
  </g>`
}

export function pressArt (s) {
  const letters = pages.slice(0, 12).map((p, i) => pressed(s.done, i) ? p.letters : '').join('')
  const recent = letters.slice(-1)
  const pile = Array.from({ length: 7 }, (_, j) => `<path d="M${189 + j % 3} ${186 - j * 2} l57 -2 22 8 -61 3Z" fill="#ffe8bd" stroke-width="1.4"/>`).join('')
  return `<svg class="machine ${letters ? 'running' : ''}" viewBox="0 0 342 217" aria-hidden="true">
    <g fill="#15242a" stroke="#15242a" stroke-linecap="round" stroke-linejoin="round" stroke-width="3">
      <path d="M9 189Q124 179 186 187T334 193L214 200L244 205L40 202L90 198Z" fill="#773d1b" opacity=".24" stroke="none"/>
      <path d="M121 176H282L288 189H115ZM138 30H152V180H138ZM245 30H260V181H245Z"/>
      <path d="M124 175H264M127 181H272M143 42V147M149 46V145M250 50V153M256 40V157" fill="none" stroke="#dbb578" stroke-width="2"/>
      <g class="flywheel" transform-origin="251 85">
        <circle cx="251" cy="85" r="37" fill="#ffe9be" stroke-width="5"/>
        <circle cx="251" cy="85" r="32" fill="none" stroke="#ac3523"/>
        <path d="M250 52V118M218 85H283M228 62L274 109M228 108L274 62" stroke-width="5"/>
        <circle cx="251" cy="85" r="10" fill="#c84520"/>
        <circle cx="251" cy="85" r="5" fill="#ffedbf"/>
      </g>
      <path d="M119 29L130 21H260L267 28L261 44H126Z" fill="#ac3015"/>
      <path d="M126 27H261M138 36H224" stroke="#ffdd96" stroke-width="3"/>
      <path d="M185 12H211V51H185ZM178 98H216V110H178Z" fill="#142a33"/>
      <path d="M188 16L205 13M188 24L207 21M188 39L207 34M188 47L207 42" stroke="#fada96" stroke-width="2"/>
      <path d="M105 139H251L257 151L115 157H100Z" fill="#99532b"/>
      <path d="M114 142H252" stroke="#ffdb9a"/>
      <g class="pressBed">
        <path d="M181 38H209V94H181Z"/>
        <path d="M185 48L206 43M185 55L206 50M185 62L206 57M185 69L206 64M185 76L206 71M185 83L206 78M185 90L206 85" stroke="#ffdd96" stroke-width="2"/>
        <path d="M164 91H222L233 104H151ZM145 104H236V113H145Z" fill="#a12b1b"/>
        <path d="M152 108H229" stroke="#f7c483" stroke-width="1.7"/>
      </g>
      <g class="pullArm" transform-origin="196 77">
        <path d="M194 72L71 91L51 88L23 95L25 103L52 99L67 101L200 81Z" fill="#bf481d"/>
        <path d="M28 97L49 93M78 94L184 78" stroke="#ffe6ac" stroke-width="2"/>
        <circle cx="196" cy="77" r="10" fill="#ffecbf"/>
        <circle cx="196" cy="77" r="3"/>
      </g>
      <path d="M129 138L241 130L258 139H161Z" fill="#ffe8bc"/>
      <g class="prints">
        <path d="M150 136L217 127Q244 136 272 148L208 154Z" fill="#fff1cf"/>
        <path d="M203 137L237 144M189 135L214 141L206 144M223 139L221 142" stroke="#c33720" stroke-width="2"/>
      </g>
      ${pile}
      ${letters.length ? worker(letters[0], 56, 153, -6, 'lift') : ''}
      ${letters.length > 1 ? worker(letters[1], 107, 163, 9, 'jog') : ''}
      ${letters.length > 2 ? worker(recent, 300, 157, 7, 'carry') : ''}
      <path d="M23 199L72 197M93 203L110 203M177 207L246 206M286 199L316 199M18 187L40 184" stroke-width="1.7" fill="none"/>
    </g>
  </svg>`
}

// The positions refer to buildings on the original map, in percentage units.
const places = [[22, 14], [65, 67], [45, 12], [52, 36], [19, 57], [66, 31], [33, 36], [90, 79],
  [16, 84], [11, 36], [76, 86], [41, 84], [51, 56], [84, 38], [63, 11], [84, 13]]

export function atlas (s, book, i) {
  const total = places.filter((_, n) => pressed(s.streets, n)).length
  const [name, mark, letter] = streets[i]
  const mask = places.map(([x, y], n) => pressed(s.streets, n) ?
    `radial-gradient(ellipse 19% 27% at ${x}% ${y}%, black 60%, transparent)` : '').filter(Boolean).join(',')
  const price = book.streetCost(i)
  const signed = pressed(s.streets, i)
  const resolved = pressed(s.proofs, i)
  const hasPlate = pressed(s.plates, i)
  const ask = s.request === i + 17
  const plate = book.plateCost(i)
  const order = (act, title, cost = 0) => `<button data-do="${act}" class="mainAction" ${cost ? 'data-price="' + cost + '"' : ''} ${cost > s.ink ? 'disabled' : ''}>${title}${cost ? icon('ink', 16) + cost : ''}</button>`
  const cmd = signed ? (ask ? order('open-' + (i + 16), 'Deliver the flower') : order('address-' + i, 'Direct a request here')) :
    resolved ? order('sign-' + i, 'Print the street', price) :
      hasPlate ? order('open-' + (i + 16), 'Play this proof') :
        pressed(s.done, i) && (s.done & 8) ? order('plate-' + (i + 16), 'Print night proof', plate) : order('pages', 'View the contents')
  const info = signed ? (ask ? 'Delivery requested. Take the flower to the door for three free print runs.' :
    'This street now adds two maps to every run. You can send the next flower request here.') :
    resolved ? 'Both letters found. Put this street on the map to add two copies to every run.' :
      (s.done & 8) ? 'Complete night proof ' + numberOf(i + 16) + ' before adding this street to the map.' :
        'Bind page 4 to start. Each night proof recovers a street name for the map.'
  return `<div class="districts">
    <p class="atlasIndex">${total} / 16 streets in print &nbsp; · &nbsp; ${s.batch} maps per run</p>
    <div class="streetPlan">
      <img src="../media/atlas.webp" width="1536" height="1024" class="under" alt="The Vale survey, a town on two banks of a river">
      ${mask ? `<img alt="" class="colour" src="../media/atlas.webp" width="1536" height="1024" style="mask-image:${total === 16 ? 'none' : mask}">` : ''}
      ${places.map(([x, y], n) => {
        const inPrint = pressed(s.streets, n), can = pressed(s.proofs, n)
        return `<button class="pin ${inPrint ? 'signed' : can ? 'available' : ''}" style="left:${x}%;top:${y}%" data-do="district-${n}" title="${streets[n][0]}"
          aria-pressed="${n === i}">${inPrint ? streets[n][1] : n + 1}<span class="visually-hidden"> ${streets[n][0]}${inPrint ? ', in print' : can ? ', ready' : ', missing'}</span></button>`
      }).join('')}
    </div>
    <div class="address">
      <h3>${mark} · ${name}</h3>
      <p>${info}</p>
      <div class="foot">${cmd}</div>
      ${signed ? `<blockquote>“${letter}”</blockquote>` : ''}
    </div>
    ${total === 16 ? `<p class="closing">All the street names are back. Even the postman is out of excuses.</p>
      <a href="../media/atlas.webp" class="textLink" download="Vale-survey.webp">${icon('download', 18)} Keep the full engraving</a>` : ''}
  </div>`
}
