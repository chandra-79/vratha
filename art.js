// One medallion for each practice, drawn by code. Symbols only: each shows what the deity carries or is loved for.
// The canvas is 400 by 400 and is cropped to a circle.
const { medallion, COLOURS, blend } = (() => {
const r1 = n => Math.round(n * 10) / 10;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const at = (x, y, a = 0, s = 1) => `transform="translate(${r1(x)} ${r1(y)})${a ? ` rotate(${r1(a)})` : ''}${s !== 1 ? ` scale(${s})` : ''}"`;
const g = (t, inside, o = '') => `<g ${t} ${o}>${inside}</g>`;
const dot = (x, y, r, fill, o = '') => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${fill}" ${o}/>`;
const path = (d, fill, o = '') => `<path d="${d}" fill="${fill}" ${o}/>`;
const line = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const petal = (w, h) => `M0 0C${-w} ${r1(-h * .3)} ${r1(-w * .8)} ${r1(-h * .75)} 0 ${-h}C${r1(w * .8)} ${r1(-h * .75)} ${w} ${r1(-h * .3)} 0 0Z`;
const ring = (n, w, h, off, fill, o = '') => many(n, i => `<path d="${petal(w, h)}" transform="rotate(${r1(i * 360 / n)}) translate(0 ${-off})" fill="${fill}" ${o}/>`);
const blend = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('');
let uid = 0;
const radial = (c1, c2, mid = 55) => { const id = 'm' + ++uid; return [`url(#${id})`, `<radialGradient id="${id}" cx=".5" cy=".42" r=".68"><stop offset="0" stop-color="${c1}"/><stop offset="${mid}%" stop-color="${c2}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`]; };
const down = (...cs) => { const id = 'm' + ++uid; return [`url(#${id})`, `<linearGradient id="${id}" x2="0" y2="1">${cs.map((c, i) => `<stop offset="${r1(i / (cs.length - 1) * 100)}%" stop-color="${c}"/>`).join('')}</linearGradient>`]; };
const GOLD = ['#ffe9a8', '#f3b437', '#b8700f'];

// The lotus seat that most of the medallions share.
const seat = (y, c1, c2, w = 1) => g(at(200, y, 0, w),
  many(7, i => { const k = i - 3; return `<path d="${petal(24, 62)}" ${at(k * 21, 10, k * 17)} fill="${c2}"/>`; }) +
  many(6, i => { const k = i - 2.5; return `<path d="${petal(21, 50)}" ${at(k * 23, 14, k * 15)} fill="${c1}"/>`; }) +
  `<ellipse cx="0" cy="14" rx="78" ry="9" fill="${c2}"/>`);
const lotus = (x, y, s, c1, c2, c3 = '#ffd772') => g(at(x, y, 0, s),
  many(5, i => { const k = i - 2; return `<path d="${petal(17, 54)}" ${at(k * 5, 0, k * 30)} fill="${c2}"/>`; }) +
  many(4, i => { const k = i - 1.5; return `<path d="${petal(15, 46)}" ${at(k * 5, 0, k * 26)} fill="${c1}"/>`; }) + path(petal(12, 38), c3));
const diya = (x, y, s = 1) => g(at(x, y, 0, s), `<g class="flame">${path('M0 -8C-12 -18 -7 -32 0 -46C7 -32 12 -18 0 -8Z', '#ffb52e')}${path('M0 -10C-6 -16 -4 -24 0 -32C4 -24 6 -16 0 -10Z', '#fff3c4')}</g>${path('M-26 -8H26C24 8 12 14 0 14S-24 8 -26 -8Z', '#c4631c')}${path('M-26 -8H26L24 -2H-24Z', '#f0a04b')}`);
const feather = (s = 1, a = 0, x = 0, y = 0) => g(at(x, y, a, s),
  line('M0 0Q-3 -60 0 -118', '#e8c66a', 3) +
  many(13, i => { const t = i / 12, h = -28 - t * 78, l = 26 - Math.abs(t - .55) * 18; return line(`M0 ${r1(h + 14)}Q${r1(-l * .5)} ${r1(h + 6)} ${r1(-l)} ${r1(h - 6)}M0 ${r1(h + 14)}Q${r1(l * .5)} ${r1(h + 6)} ${r1(l)} ${r1(h - 6)}`, i % 2 ? '#2fa36b' : '#1c7f5b', 3.4); }) +
  `<ellipse cx="0" cy="-112" rx="25" ry="31" fill="#2fa36b"/><ellipse cx="0" cy="-111" rx="19" ry="24" fill="#d9a63a"/><ellipse cx="0" cy="-109" rx="14" ry="17" fill="#17a2a6"/>` + path('M0 -96C-13 -101 -11 -119 0 -114C11 -119 13 -101 0 -96Z', '#0d3f63'));
const trident = (c, w = 9) => line('M0 150V-96', c, w) + path('M0 -150C-11 -128 -9 -112 0 -92C9 -112 11 -128 0 -150Z', c) +
  line('M0 -66C-46 -64 -58 -92 -50 -132', c, w) + line('M0 -66C46 -64 58 -92 50 -132', c, w) + path('M-50 -146L-61 -118L-42 -122Z', c) + path('M50 -146L61 -118L42 -122Z', c) + line('M-15 -52H15', c, w + 2);

const DRAW = {
  ganapati(c) { // The elephant face, a crown and a modak
    const [skin, d1] = down('#ffcf8a', '#e88b3c'), [ear, d2] = down('#f3a65a', '#c4601f'), [gold, d3] = down(...GOLD);
    return d1 + d2 + d3 + seat(338, '#ff9d6e', '#c93f1e', 1.15) +
      path('M146 150C92 108 40 140 52 206C60 252 108 262 142 232Z', ear) + path('M254 150C308 108 360 140 348 206C340 252 292 262 258 232Z', ear) +
      path('M136 162C104 140 74 158 80 200C86 230 114 236 136 218Z', '#f9b98a', 'opacity=".75"') + path('M264 162C296 140 326 158 320 200C314 230 286 236 264 218Z', '#f9b98a', 'opacity=".75"') +
      path('M200 112C146 112 130 152 136 196C141 232 164 244 172 262C178 300 196 326 226 318C250 311 252 284 234 280C224 278 220 288 226 294C212 296 210 276 214 258C236 246 259 232 264 196C270 152 254 112 200 112Z', skin) +
      line('M178 262Q196 268 213 261M180 280Q196 285 210 279M186 297Q199 300 211 293', '#b85a1c', 2.6, 'opacity=".7"') +
      path('M160 238C150 258 138 264 128 262C140 250 144 240 146 226Z', '#fff6e2') + path('M240 238C246 248 252 252 260 252C254 244 253 236 254 226Z', '#fff6e2') +
      path('M148 128C152 92 172 82 200 44C228 82 248 92 252 128C226 116 174 116 148 128Z', gold) + dot(200, 40, 8, '#ffe9a8') + dot(200, 98, 9, '#d5213b') + dot(172, 108, 5, '#1f9a6b') + dot(228, 108, 5, '#1f9a6b') +
      line('M146 131Q200 112 254 131', '#ffe9a8', 7) + line('M180 146Q200 152 220 146M182 156Q200 162 218 156', '#fff6e2', 4) + path(petal(7, 26), '#d5213b', at(200, 176)) +
      line('M160 182Q170 174 181 183', '#3a1206', 4) + line('M219 183Q230 174 240 182', '#3a1206', 4) + dot(171, 187, 5, '#3a1206') + dot(229, 187, 5, '#3a1206');
  },
  rama(c) { // The bow Kodanda and one arrow
    const [gold, d1] = down(...GOLD);
    return d1 + seat(336, '#ff9fb0', '#c43a63', 1.1) + g(at(200, 178, 38),
      path('M-26 -138C74 -104 74 -30 40 0C74 30 74 104 -26 138C48 92 44 36 18 0C44 -36 48 -92 -26 -138Z', gold) + line('M-26 -138L-26 138', '#fff3d0', 2.6) +
      many(3, i => dot(46 - Math.abs(i - 1) * 2, (i - 1) * 64, 6, '#d5213b')) + `<rect x="19" y="-20" width="24" height="40" rx="8" fill="#a5261f"/>` +
      line('M-112 0H122', '#f7e3b4', 6) + path('M154 0L116 -17L125 0L116 17Z', '#ffe9a8') + path('M-120 0L-146 -20H-112L-92 0L-112 20H-146Z', '#ff7a45'));
  },
  krishna() { // The flute and a peacock feather
    const [reed, d1] = down('#ffdf96', '#c9801f');
    return d1 + seat(338, '#bfeee6', '#2b9a95', 1.1) + feather(1.55, 16, 178, 262) +
      g(at(200, 232, -24), `<rect x="-150" y="-13" width="300" height="26" rx="13" fill="${reed}"/>` + many(6, i => `<ellipse cx="${-30 + i * 25}" cy="-2" rx="5" ry="6" fill="#4a2408"/>`) + dot(-104, -2, 7, '#4a2408') +
        many(3, i => `<rect x="${[-134, -72, 122][i]}" y="-14.5" width="11" height="29" rx="3" fill="#d5213b"/>`) + line('M132 12Q146 34 134 54', '#ffcf5a', 3) + path('M134 50L124 80H144Z', '#ff8a3d'));
  },
  hanuman() { // The mace and the mountain he carried
    const [gold, d1] = down(...GOLD), [hill, d2] = down('#3d8a57', '#134a33');
    return d1 + d2 + path('M24 330L92 226L126 258L176 176L232 262L270 218L376 330V400H24Z', hill) + path('M176 176L150 219L172 212L184 226L206 222Z', '#9fdcae') + many(9, i => dot(70 + i * 32, 318 - (i % 3) * 16, 7, i % 2 ? '#ffd35c' : '#7fd3a0')) +
      g(at(206, 206, 32), `<rect x="-9" y="-40" width="18" height="190" rx="9" fill="${gold}"/>` + dot(0, 152, 15, '#f3b437') + many(4, i => `<rect x="-13" y="${-20 + i * 44}" width="26" height="9" rx="4" fill="#a5261f"/>`) +
        path('M-54 -88C-54 -128 -28 -148 0 -148S54 -128 54 -88S30 -34 0 -34S-54 -48 -54 -88Z', gold) + line('M-52 -98Q0 -76 52 -98M-52 -76Q0 -54 52 -76', '#a5261f', 6) + line('M-26 -142Q-38 -90 -22 -40M26 -142Q38 -90 22 -40', '#b8700f', 3) + path('M0 -178L-13 -146H13Z', '#ffe9a8'));
  },
  shiva() { // The trident, the drum and the moon over Kailasa
    const [snow, d1] = down('#ffffff', '#7fa9b5');
    return d1 + path('M10 342L118 196L160 240L212 158L286 254L316 224L394 342V400H10Z', '#1d3a47') + path('M58 400L200 206L342 400Z', snow, 'opacity=".9"') + path('M200 206L170 247L188 268L200 252L216 274L232 250Z', '#fff') +
      path('M306 62A44 44 0 1 0 340 128A36 36 0 1 1 306 62Z', '#fff3cf') + g(at(200, 206), trident('#f6d27a', 9) + g(at(0, -14, -14), path('M-40 -25L40 25V-25L-40 25Z', '#c4511c') + `<ellipse cx="-40" cy="0" rx="8" ry="25" fill="#ffe3b0"/><ellipse cx="40" cy="0" rx="8" ry="25" fill="#ffe3b0"/>` + line('M0 -8V8', '#ffe9a8', 7) + line('M4 0Q22 24 12 44', '#ffe9a8', 2.4) + dot(12, 46, 5, '#ffe9a8')));
  },
  mrityunjaya() { // Water falling on the linga
    const [stone, d1] = down('#8b8177', '#2f2822'), [pot, d2] = down('#ffd08a', '#a8581c');
    return d1 + d2 + line('M94 40H306', '#e6c9a0', 5) + line('M200 40V56M168 40L176 66M232 40L224 66', '#e6c9a0', 3) + path('M164 66H236C252 92 238 122 200 128C162 122 148 92 164 66Z', pot) + `<rect x="160" y="60" width="80" height="11" rx="5" fill="#ffe3b0"/>` +
      `<g class="drip">${many(3, i => path('M0 0C-5 8 -5 13 0 14C5 13 5 8 0 0Z', '#aee4ee', at(200, 132 + i * 17)))}</g>` +
      path('M146 306V236C146 202 168 184 200 184S254 202 254 236V306Z', stone) + many(3, i => line(`M162 ${226 + i * 13}Q200 ${238 + i * 13} 238 ${226 + i * 13}`, '#fff6e2', 5)) + dot(200, 246, 8, '#d5213b') +
      path('M84 300H298L352 288V304L306 326C292 350 264 356 200 356S108 346 94 326Z', '#5b5047') + path('M84 300H298L352 288V296L300 311H90Z', '#9d9287') +
      g(at(200, 188), path(petal(12, 36), '#4fae6d', at(0, 6)) + path(petal(12, 34), '#3a9159', at(-3, 6, -48)) + path(petal(12, 34), '#3a9159', at(3, 6, 48))) + lotus(110, 372, .7, '#ffc7b0', '#e2764f') + lotus(290, 372, .7, '#ffc7b0', '#e2764f');
  },
  narayana() { // The discus and the conch
    const [gold, d1] = down(...GOLD), [shell, d2] = down('#fffaf0', '#d9b98c');
    return d1 + d2 + seat(344, '#ffb0bd', '#c93b62', 1.15) + g(at(200, 140), `<g class="spin">${many(16, i => `<path d="M-9 -84L6 -116L11 -84Z" transform="rotate(${i * 22.5})" fill="#ffd35c"/>`)}<circle r="86" fill="${gold}"/><circle r="70" fill="#8f2a12"/>${ring(8, 11, 50, 14, '#ffd35c')}<circle r="86" fill="none" stroke="#fff0b8" stroke-width="3"/></g>` + dot(0, 0, 17, '#ffe9a8') + dot(0, 0, 8, '#d5213b')) +
      g(at(204, 274, -28, 1.02), path('M-92 6C-70 -40 -20 -54 24 -40C64 -28 88 -6 100 10C76 8 62 14 48 28C24 50 -34 48 -60 26C-70 18 -80 10 -92 6Z', shell) + path('M-24 24C6 34 44 26 82 6C62 40 6 56 -24 24Z', '#ef9a86') + line('M-46 -30Q-34 -4 -48 22M-22 -44Q-8 -12 -24 26M6 -46Q22 -14 6 16', '#b98d57', 3) + dot(-94, 6, 6, '#f3b437'));
  },
  gayatri() { // The morning sun over the river
    const [sun, d1] = radial('#fffbe0', '#ffb52e', 90), [sea, d2] = down('#d5642a', '#5e1c0c');
    return d1 + d2 + `<g class="spin slow" style="transform-origin:200px 212px">${g(at(200, 212), many(24, i => `<path d="M-${i % 2 ? 5 : 8} -98L0 -${i % 2 ? 148 : 186}L${i % 2 ? 5 : 8} -98Z" transform="rotate(${i * 15})" fill="#ffd772" opacity="${i % 2 ? .65 : .95}"/>`))}</g>` + dot(200, 212, 90, sun) +
      path('M0 262H400V400H0Z', sea) + many(7, i => `<rect x="${200 - (92 - i * 6 + (i % 2) * 16)}" y="${272 + i * 15}" width="${2 * (92 - i * 6 + (i % 2) * 16)}" height="5" rx="2.5" fill="#ffd772" opacity="${.9 - i * .1}" class="sway" style="animation-delay:-${i}s"/>`) + lotus(200, 352, 1.35, '#ffe2cf', '#ff9d7a') + lotus(96, 340, .7, '#ffd0ba', '#e8764a') + lotus(304, 340, .7, '#ffd0ba', '#e8764a');
  },
  durga() { // The trident, two swords and a red lotus
    const [steel, d1] = down('#ffffff', '#b9c4c4');
    const sword = a => g(at(200, 236, a), path('M-9 -8L-7 -168L0 -190L7 -168L9 -8Z', steel) + line('M0 -20V-166', '#8fa0a0', 2) + `<rect x="-26" y="-10" width="52" height="11" rx="5" fill="#f3b437"/><rect x="-6" y="0" width="12" height="40" rx="5" fill="#7c1420"/>` + dot(0, 44, 9, '#f3b437'));
    return d1 + many(18, i => `<path d="M-6 -150L0 -196L6 -150Z" ${at(200, 200, i * 20)} fill="#ff9d5c" opacity=".55"/>`) + sword(-42) + sword(42) + g(at(200, 206), trident('#ffcf5a', 10)) +
      seat(330, '#ff6b6b', '#a80f24', 1.35) + g(at(200, 226), ring(8, 13, 32, 3, '#ff5a4f') + ring(8, 9, 21, 2, '#ffb39c') + dot(0, 0, 8, '#ffd772'));
  },
  lakshmi() { // A full lotus and falling gold
    const [gold, d1] = down(...GOLD), coin = (x, y, s) => g(at(x, y, 0, s), `<circle r="18" fill="${gold}"/><circle r="13" fill="none" stroke="#b8700f" stroke-width="2"/>` + g('', ring(5, 3.4, 9, 0, '#b8700f')));
    return d1 + path('M0 318Q100 300 200 318T400 318V400H0Z', '#5c1230') + line('M40 346Q100 334 160 346T280 346T370 346M90 370Q150 360 210 370T310 370', '#ffb3bd', 3, 'opacity=".45"') +
      g(at(200, 306, 0, 1.55), many(9, i => { const k = i - 4; return `<path d="${petal(23, 92)}" ${at(k * 5, 0, k * 21)} fill="#d8326b"/>`; }) + many(8, i => { const k = i - 3.5; return `<path d="${petal(21, 80)}" ${at(k * 5, 0, k * 19)} fill="#ff7d9b"/>`; }) + many(5, i => { const k = i - 2; return `<path d="${petal(18, 64)}" ${at(k * 5, 0, k * 17)} fill="#ffc3cc"/>`; }) + path(petal(15, 48), '#fff1ea')) +
      `<g class="sway">${coin(200, 84, 1.25)}${coin(134, 62, .8)}${coin(268, 66, .85)}${coin(164, 128, .72)}${coin(240, 126, .66)}</g>` + coin(88, 344, .9) + coin(312, 346, .9) + coin(116, 362, .7);
  },
  saraswati() { // The veena and a white lotus
    const [wood, d1] = down('#e59a4c', '#8a3d12'), [w2, d2] = down('#f6bb70', '#a5501b');
    return d1 + d2 + seat(346, '#ffffff', '#b9cdbb', 1.2) + g(at(200, 196, -34), `<rect x="-128" y="-12" width="226" height="24" rx="8" fill="${wood}"/>` + dot(118, 4, 60, w2) + dot(118, 4, 60, 'none', 'stroke="#fff0cf" stroke-width="4"') + dot(118, 4, 9, '#5e260b') + ring(8, 5, 15, 0, '#fff0cf', at(118, 4)) + dot(-104, 34, 32, w2) + dot(-104, 34, 32, 'none', 'stroke="#fff0cf" stroke-width="3"') +
        many(13, i => `<rect x="${-88 + i * 11.5}" y="-14" width="3.4" height="28" fill="#ffe3a0"/>`) + path('M-126 -12C-152 -14 -168 2 -160 20C-154 32 -138 28 -140 16C-150 18 -148 4 -126 12Z', '#f3b437') + many(3, i => line(`M-124 ${-5 + i * 5}L140 ${-3 + i * 5}`, '#fff8e2', 1.4)) + many(4, i => `<g ${at(-112 + i * 16, i % 2 ? 17 : -17)}><rect x="-2" y="-9" width="4" height="18" fill="#7a3510"/><circle cy="${i % 2 ? 10 : -10}" r="5" fill="#fff0cf"/></g>`));
  },
  subrahmanya() { // The spear, in front of an open peacock tail
    const [gold, d1] = down('#fff4c4', '#f3b437', '#c67b12');
    return d1 + many(9, i => { const k = i - 4; return feather(1.28 - Math.abs(k) * .02, k * 21, 200, 284); }) + g(at(200, 204), line('M0 -20V170', '#c4511c', 11) + path('M0 -166C-52 -104 -44 -50 0 -12C44 -50 52 -104 0 -166Z', gold) + path('M0 -140C-24 -98 -20 -66 0 -42C20 -66 24 -98 0 -140Z', '#fffbe6') + dot(0, -84, 9, '#d5213b') + `<rect x="-19" y="-14" width="38" height="12" rx="6" fill="#d5213b"/>` + dot(0, 8, 9, '#ffd35c')) + seat(352, '#ffc27a', '#c4511c', 1.1);
  },
  custom() { // A lamp on a lotus
    return seat(330, '#ffc27a', '#b8481a', 1.7) + `<circle cx="200" cy="170" r="104" fill="#ffcf70" opacity=".16"/><circle cx="200" cy="176" r="66" fill="#ffcf70" opacity=".22"/>` + diya(200, 252, 2.5);
  },
};
const COLOURS = {
  ganapati: ['#8f2b0c', '#ffb14a'], rama: ['#12523d', '#a3dfb3'], krishna: ['#0b4a58', '#86dcd4'], hanuman: ['#93350a', '#ffa35c'], shiva: ['#284a58', '#bfdfe4'], mrityunjaya: ['#553d29', '#eccfa6'],
  narayana: ['#774e00', '#ffd766'], gayatri: ['#99380c', '#ffcb75'], durga: ['#93141f', '#ff9c88'], lakshmi: ['#96224a', '#ffb7c1'], saraswati: ['#37594a', '#dfeedd'], subrahmanya: ['#1a5838', '#f5c159'], custom: ['#6d3a1c', '#f3ba83'],
};
function medallion(id, cls = '') {
  const [deep, light] = COLOURS[id] || COLOURS.custom, [bg, d] = radial(blend(light, deep, .5), blend(deep, '#000000', .86), 78);
  return `<svg xmlns="http://www.w3.org/2000/svg" class="medallion ${cls}" viewBox="0 0 400 400" aria-hidden="true" focusable="false">${d}<rect width="400" height="400" fill="${bg}"/>${many(28, i => `<path d="${petal(15, 58)}" transform="translate(200 200) rotate(${r1(i * 360 / 28)}) translate(0 -138)" fill="${light}" opacity=".13"/>`)}${(DRAW[id] || DRAW.custom)()}</svg>`;
}
return { medallion, COLOURS, blend };
})();
