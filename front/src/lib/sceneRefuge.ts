// Decor « sentier vers le refuge », genere avec le moteur low-poly de la vitrine.
// La scene est rendue en calques : ce qui bouge est isole du decor fixe.

import { Scene, band, cloud, dome, facet, fan, fbm, lupin, mountainRange, mulberry, pine } from './lowpoly'
import type { Peak, Poly, Vec } from './lowpoly'

const W = 1440
const H = 800

export interface Layer {
  id: string
  className: string
  svg: string
}

const stops = (c: string[]) =>
  c.map((col, i) => `<stop offset="${(i / (c.length - 1)).toFixed(2)}" stop-color="${col}"/>`).join('')

const linear = (id: string, c: string[]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(c)}</linearGradient>`

const fade = (id: string, col: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset="1" stop-color="${col}" stop-opacity="0.8"/></linearGradient>`

const glow = (id: string, col: string, op: number) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${op}"/><stop offset="0.4" stop-color="${col}" stop-opacity="${op * 0.4}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`

function sky() {
  return `<defs>${linear('rhSkyD', ['#4f8fc4', '#8fbbd8', '#e9d3cf', '#ffd2a1'])}${linear('rhSkyN', ['#0b0f2c', '#252459', '#6a4478', '#e08466'])}${fade('rhHazeD', '#ffe0c4')}${fade('rhHazeN', '#8a5478')}${glow('rhSun', '#fff0c8', 0.95)}${glow('rhMoon', '#e9ecff', 0.55)}${glow('rhLamp', '#ffb24d', 0.95)}</defs>
<rect width="${W}" height="${H}" fill="url(#rhSkyD)"/><rect class="dn-night" width="${W}" height="${H}" fill="url(#rhSkyN)"/>`
}

const haze = (y: number, h: number, o = 1) =>
  `<g opacity="${o}"><rect class="dn-day" x="0" y="${y}" width="${W}" height="${h}" fill="url(#rhHazeD)"/><rect class="dn-night" x="0" y="${y}" width="${W}" height="${h}" fill="url(#rhHazeN)"/></g>`

function sunAndMoon() {
  return `<g class="dn-day"><circle cx="700" cy="262" r="210" fill="url(#rhSun)"/><circle cx="700" cy="262" r="46" fill="#fff6df"/></g>
<g class="dn-night"><circle cx="1290" cy="120" r="120" fill="url(#rhMoon)"/><circle cx="1290" cy="120" r="32" fill="#f3efe2"/><circle cx="1280" cy="112" r="7" fill="#dcd7c9"/><circle cx="1301" cy="128" r="5" fill="#dcd7c9"/></g>`
}

function stars() {
  const r = mulberry(5)
  let still = ''
  let twinkle = ''
  for (let i = 0; i < 110; i++) {
    const x = (r() * W).toFixed(0)
    const y = (r() * 330).toFixed(0)
    const rad = (0.6 + r() * 1.4).toFixed(1)
    if (i % 4 === 0) twinkle += `<circle class="tw" style="animation-delay:-${(r() * 4).toFixed(2)}s" cx="${x}" cy="${y}" r="${rad}" fill="#f4f1ff"/>`
    else still += `<circle cx="${x}" cy="${y}" r="${rad}" fill="#f4f1ff" opacity="0.85"/>`
  }
  return { still: `<g class="dn-night">${still}</g>`, twinkle: `<g class="dn-night">${twinkle}</g>` }
}

// calottes de neige : les facettes proches d'un sommet passent en neige
function snow(polys: Poly[], peaks: Peak[], base: number, seed: number): Poly[] {
  return polys.map((p) => {
    const cx = (p.pts[0][0] + p.pts[1][0] + p.pts[2][0]) / 3
    const cy = (p.pts[0][1] + p.pts[1][1] + p.pts[2][1]) / 3
    const capped = peaks.some((k) => {
      const line = base - k.h + k.h * 0.21 + (fbm(cx / 34, k.x / 90, seed) - 0.5) * k.h * 0.2
      return Math.abs(cx - k.x) < 110 && cy < line
    })
    return capped ? { ...p, mat: 'q' } : p
  })
}

// ruban le long d'une courbe, facettes d'autant plus larges qu'on est pres
function trail(path: Vec[], widths: number[]): Poly[] {
  const pts: Vec[] = []
  const ws: number[] = []
  const at = (a: number, b: number, c: number, d: number, t: number) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
  for (let i = 0; i < path.length - 1; i++) {
    const p0 = path[Math.max(0, i - 1)]
    const p1 = path[i]
    const p2 = path[i + 1]
    const p3 = path[Math.min(path.length - 1, i + 2)]
    for (let k = 0; k < 6; k++) {
      const t = k / 6
      pts.push([at(p0[0], p1[0], p2[0], p3[0], t), at(p0[1], p1[1], p2[1], p3[1], t)])
      ws.push(widths[i] + (widths[i + 1] - widths[i]) * t)
    }
  }
  pts.push(path[path.length - 1])
  ws.push(widths[widths.length - 1])
  const r = mulberry(431)
  const side = (s: number): Vec[] =>
    pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)]
      const b = pts[Math.min(pts.length - 1, i + 1)]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const w = (ws[i] / 2) * (0.85 + r() * 0.3)
      return [p[0] - ((b[1] - a[1]) / len) * w * s, p[1] + ((b[0] - a[0]) / len) * w * s * 0.55]
    })
  const L = side(1)
  const R = side(-1)
  const out: Poly[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const depth = i / pts.length
    out.push({ pts: [L[i], R[i], L[i + 1]], mat: 'd', s: 0.6 + r() * 0.14, a: 1 - depth * 0.5 })
    out.push({ pts: [R[i], R[i + 1], L[i + 1]], mat: 'd', s: 0.52 + r() * 0.14, a: 1 - depth * 0.5 })
  }
  return out
}

function cairn(S: Scene, x: number, base: number, k: number, seed: number) {
  const stones: [number, number, number, number][] = [
    [0, 0, 20, 12],
    [-2, -10, 15, 10],
    [2, -18, 11, 8],
    [0, -24, 7, 6],
  ]
  S.raw(`<ellipse cx="${x + 6 * k}" cy="${base + 2}" rx="${26 * k}" ry="${5 * k}" fill="#141228" opacity="0.3"/>`)
  stones.forEach(([dx, dy, w, h], i) =>
    S.polys(dome({ cx: x + dx * k, base: base + dy * k, w: w * k, h: h * k, seed: seed + i, mat: 's', step: 7 * k })),
  )
}

// balise de randonnee : piquet et marques blanche et rouge
function waymark(x: number, base: number, k: number) {
  const q = (dx: number, dy: number, w: number, h: number, fill: string) =>
    `<rect x="${x + dx * k}" y="${base + dy * k}" width="${w * k}" height="${h * k}" fill="${fill}"/>`
  return `<g class="mark">${q(-4, -46, 8, 46, '#6b4329')}${q(0, -46, 4, 46, '#4d2f1d')}${q(-6, -44, 12, 6, '#f7f1e6')}${q(-6, -36, 12, 6, '#d8402f')}</g>`
}

function signpost(x: number, base: number) {
  const board = (y: number, dir: 1 | -1, len: number) => {
    const x0 = x - 8 * dir
    const x1 = x + len * dir
    return `<polygon points="${x0},${y} ${x1},${y - 3} ${x1 + 20 * dir},${y + 12} ${x1},${y + 27} ${x0},${y + 24}" fill="#c08653"/><polygon points="${x0},${y + 13} ${x1 + 20 * dir},${y + 12} ${x1},${y + 27} ${x0},${y + 24}" fill="#9c6539"/><rect x="${Math.min(x, x + (len - 14) * dir) + 6}" y="${y + 9}" width="${len - 30}" height="5" rx="2" fill="#f7f1e6" opacity="0.85"/>`
  }
  return `<g class="sign"><ellipse cx="${x + 12}" cy="${base + 3}" rx="44" ry="9" fill="#141228" opacity="0.3"/><polygon points="${x - 8},${base} ${x - 6},${base - 150} ${x},${base - 158} ${x},${base}" fill="#8a5a36"/><polygon points="${x},${base} ${x},${base - 158} ${x + 6},${base - 150} ${x + 8},${base}" fill="#5b3a22"/>${board(base - 146, 1, 62)}${board(base - 108, -1, 54)}</g>`
}

// le refuge : soubassement en pierre, murs en bois, toit, fenetres allumees
function hut(S: Scene, x: number, base: number) {
  const P = (dx: number, dy: number): Vec => [x + dx, base + dy]
  const quad = (a: Vec, b: Vec, c: Vec, d: Vec, mat: string, s: number, al = 0.6): Poly[] => {
    const m: Vec = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4]
    return [
      { pts: [a, b, m], mat, s: s + 0.08, a: al },
      { pts: [b, c, m], mat, s: s - 0.04, a: al },
      { pts: [c, d, m], mat, s: s - 0.08, a: al },
      { pts: [d, a, m], mat, s: s + 0.02, a: al },
    ]
  }
  S.raw(`<ellipse cx="${x + 40}" cy="${base + 6}" rx="175" ry="18" fill="#141228" opacity="0.32"/>`)
  S.raw(`<ellipse class="dn-night" cx="${x - 30}" cy="${base + 8}" rx="170" ry="46" fill="url(#rhLamp)" opacity="0.6"/>`)

  // cheminee
  S.polys(quad(P(50, -196), P(78, -196), P(78, -108), P(50, -108), 's', 0.5))
  S.polys(quad(P(45, -206), P(83, -206), P(83, -194), P(45, -194), 's', 0.78))

  // pignon (face eclairee) et long mur (a l'ombre)
  S.polys([
    { pts: [P(-92, -74), P(-40, -138), P(12, -74)], mat: 'w', s: 0.92, a: 1 },
    ...quad(P(-92, -74), P(12, -74), P(12, -20), P(-92, -20), 'w', 0.86),
    ...quad(P(12, -74), P(118, -80), P(118, -22), P(12, -20), 'w', 0.5),
    ...quad(P(-96, -20), P(12, -20), P(12, 4), P(-96, 4), 's', 0.66),
    ...quad(P(12, -20), P(122, -22), P(122, 0), P(12, 4), 's', 0.38),
  ])
  // planches
  S.raw(
    `<g stroke="#2b1810" stroke-width="1.6" opacity="0.35">${[-62, -48, -34].map((y) => `<line x1="${x - 92}" y1="${base + y}" x2="${x + 118}" y2="${base + y - 2}"/>`).join('')}</g>`,
  )

  // toit : grand pan et rive du pignon
  S.polys([
    ...quad(P(-40, -148), P(80, -154), P(138, -76), P(12, -68), 'z', 0.62, 0.9),
    ...quad(P(-40, -148), P(-106, -68), P(-92, -64), P(-40, -133), 'z', 0.92, 1),
    ...quad(P(-40, -148), P(-40, -133), P(8, -68), P(24, -68), 'z', 0.4, 0.5),
  ])
  S.raw(
    `<polyline points="${x - 40},${base - 148} ${x + 80},${base - 154}" stroke="#f7e3d2" stroke-width="3" fill="none" opacity="0.7"/>`,
  )

  // porte, fenetres
  const win = (dx: number, dy: number, w: number, h: number) =>
    `<rect x="${x + dx - 4}" y="${base + dy - 4}" width="${w + 8}" height="${h + 8}" fill="#f2dcc0"/><rect class="win" x="${x + dx}" y="${base + dy}" width="${w}" height="${h}"/><path d="M${x + dx + w / 2} ${base + dy}v${h}M${x + dx} ${base + dy + h / 2}h${w}" stroke="#4d2f1d" stroke-width="2.5"/>`
  S.raw(`<rect x="${x - 56}" y="${base - 52}" width="32" height="56" fill="#3f2416"/><rect class="win" x="${x - 49}" y="${base - 45}" width="18" height="14"/><circle cx="${x - 30}" cy="${base - 22}" r="2.6" fill="#e9b25a"/>`)
  S.raw(win(-84, -56, 18, 24) + win(-12, -56, 18, 24) + win(34, -60, 24, 26) + win(80, -62, 24, 26))
  S.raw(`<circle cx="${x - 40}" cy="${base - 96}" r="14" fill="#f2dcc0"/><circle class="win" cx="${x - 40}" cy="${base - 96}" r="10"/>`)
  // lanterne
  S.raw(`<circle class="dn-night" cx="${x - 12}" cy="${base - 18}" r="30" fill="url(#rhLamp)"/>`)
  // tas de bois
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 5 - row; i++)
      S.raw(
        `<circle cx="${x + 132 + i * 14 + row * 7}" cy="${base - 4 - row * 12}" r="7" fill="#8a5a36"/><circle cx="${x + 132 + i * 14 + row * 7}" cy="${base - 4 - row * 12}" r="3.4" fill="#d9ac74"/>`,
      )
}

function smoke(x: number, y: number) {
  const r = mulberry(61)
  let s = ''
  for (let i = 0; i < 6; i++) {
    let g = ''
    for (const [dx, dy, rad] of [[-7, 2, 9], [3, -4, 11], [10, 3, 8]] as const) {
      const pts = Array.from({ length: 10 }, (_, k) => {
        const t = (k / 10) * Math.PI * 2
        const q = rad * (0.85 + r() * 0.3)
        return `${(x + dx + Math.cos(t) * q).toFixed(1)},${(y + dy + Math.sin(t) * q).toFixed(1)}`
      })
      g += `<polygon points="${pts.join(' ')}"/>`
    }
    s += `<g class="puff" style="animation-delay:-${(i * 1.5).toFixed(1)}s">${g}</g>`
  }
  return s
}

function forest(S: Scene, n: number, x0: number, x1: number, y: (x: number) => number, h: number, seed: number, mat: string) {
  const r = mulberry(seed)
  const trees = Array.from({ length: n }, (_, i) => {
    const x = x0 + r() * (x1 - x0)
    return { x, base: y(x) + 4 + r() * 16, h: h * (0.6 + r() * 0.8), i }
  }).sort((a, b) => a.base - b.base)
  for (const t of trees) S.polys(pine(t.x, t.base, t.h, t.h * 0.27, seed + t.i, mat, 3))
}

let cache: { layers: Layer[]; css: string } | null = null

export function buildRefuge() {
  if (cache) return cache
  const scenes: { id: string; className: string; S: Scene }[] = []
  const layer = (id: string, className = '') => {
    const S = new Scene()
    scenes.push({ id, className, S })
    return S
  }
  const st = stars()

  // ciel
  const back = layer('ciel')
  back.raw(sky())
  back.raw(st.still)
  back.raw(sunAndMoon())
  layer('etoiles', 'rh-twinkle').raw(st.twinkle)

  layer('nuages-hauts', 'rh-drift-slow').polys([
    ...cloud([{ x: 250, y: 170, r: 24 }, { x: 292, y: 154, r: 36 }, { x: 340, y: 170, r: 26 }], 190, 11),
    ...cloud([{ x: 1060, y: 214, r: 20 }, { x: 1096, y: 200, r: 30 }, { x: 1136, y: 214, r: 22 }], 230, 12),
  ])

  // grands sommets enneiges
  const S = layer('sommets')
  const peaks: Peak[] = [
    { x: 60, h: 300, k: 0.9 },
    { x: 250, h: 235, k: 1.2 },
    { x: 455, h: 350, k: 1.0 },
    { x: 610, h: 250, k: 1.3 },
    { x: 860, h: 300, k: 1.2 },
    { x: 1035, h: 455, k: 1.15 },
    { x: 1125, h: 370, k: 1.6 },
    { x: 1330, h: 330, k: 1.0 },
  ]
  const far = mountainRange({ x0: -40, x1: 1480, base: 560, peaks, jag: 28, seed: 321, mat: 'f', step: 46, noise: 16 })
  S.polys(snow(far.polys, peaks.filter((p) => p.h >= 300), 560, 77))
  S.raw(haze(340, 220))

  layer('nuages-bas', 'rh-drift').polys([
    ...cloud([{ x: 140, y: 452, r: 28 }, { x: 196, y: 434, r: 42 }, { x: 258, y: 446, r: 36 }, { x: 308, y: 458, r: 24 }], 482, 13),
    ...cloud([{ x: 745, y: 440, r: 26 }, { x: 798, y: 420, r: 40 }, { x: 858, y: 430, r: 34 }, { x: 905, y: 446, r: 22 }], 468, 14),
  ])

  // contreforts et foret lointaine
  const V = layer('vallee')
  const hf = (x: number) => 548 - 13 * Math.sin(x / 150 + 0.6) - 5 * Math.sin(x / 53)
  V.polys(band({ top: hf, x0: -20, x1: 1460, bottom: 780, step: 34, seed: 331, mat: 'u', depth: 8, rim: 60 }))
  const ridgeL = mountainRange({
    x0: -40,
    x1: 780,
    base: 650,
    peaks: [
      { x: 90, h: 196, k: 0.6 },
      { x: 330, h: 151, k: 0.68 },
    ],
    jag: 14,
    seed: 341,
    mat: 'm',
    step: 40,
    noise: 12,
  })
  V.polys(ridgeL.polys)
  const ridgeR = mountainRange({
    x0: 640,
    x1: 1480,
    base: 650,
    peaks: [
      { x: 880, h: 136, k: 0.75 },
      { x: 1340, h: 216, k: 0.6 },
    ],
    jag: 14,
    seed: 342,
    mat: 'm',
    step: 40,
    noise: 12,
  })
  V.polys(ridgeR.polys)
  V.raw(haze(490, 100, 0.6))
  const h1 = (x: number) => 596 - 26 * Math.sin(x / 190 + 1) - 10 * Math.sin(x / 61)
  V.polys(band({ top: h1, x0: -20, x1: 1460, bottom: 780, step: 28, seed: 351, mat: 'i', depth: 9, rim: 46 }))
  forest(V, 130, -10, 1450, h1, 32, 360, 'u')
  const hm = (x: number) => 640 - 30 * Math.exp(-(((x - 520) / 190) ** 2)) - 20 * Math.sin(x / 140 + 2.4) - 6 * Math.sin(x / 47)
  V.polys(band({ top: hm, x0: -20, x1: 1460, bottom: 780, step: 30, seed: 361, mat: 'h', depth: 11, noise: 34, rim: 56 }))
  forest(V, 26, 410, 640, hm, 50, 365, 't')
  forest(V, 30, 640, 1010, hm, 30, 366, 'u')

  // colline du refuge
  const h2 = (x: number) => 676 - 62 * Math.exp(-(((x - 1085) / 250) ** 2)) - 34 * Math.exp(-(((x - 150) / 300) ** 2)) + 8 * Math.sin(x / 83)
  V.polys(band({ top: h2, x0: -20, x1: 1460, bottom: 812, step: 36, seed: 371, mat: 'g', depth: 13, noise: 34, rim: 90 }))
  forest(V, 30, -10, 520, (x) => h2(x) + 6, 74, 380, 't')
  forest(V, 8, 840, 930, (x) => h2(x) + 4, 96, 390, 't')
  forest(V, 9, 1260, 1360, (x) => h2(x), 100, 395, 't')

  // sentier, du premier plan jusqu'a la porte
  V.polys(
    trail(
      [
        [600, 830],
        [690, 768],
        [850, 746],
        [900, 710],
        [800, 682],
        [850, 650],
        [965, 636],
        [1037, 618],
      ],
      [190, 120, 76, 58, 42, 32, 24, 22],
    ),
  )
  V.raw(waymark(788, 678, 0.62))
  cairn(V, 938, 718, 1.6, 510)
  cairn(V, 908, 646, 0.85, 520)
  hut(V, 1085, 616)
  V.raw(waymark(905, 772, 1.15))

  // fumee et oiseaux, chacun dans son calque
  layer('fumee', 'rh-smoke').raw(smoke(1149, 396))
  layer('oiseaux', 'rh-birds').raw(
    `<g class="dn-day" fill="none" stroke="#3b3560" stroke-width="2.2" stroke-linecap="round"><path d="M800 190q9-9 18 0q9-9 18 0"/><path d="M852 166q7-7 14 0q7-7 14 0"/><path d="M760 222q5-5 10 0q5-5 10 0"/></g>`,
  )

  // premier plan : rochers, panneau, herbes et grands sapins
  const F = layer('premier-plan')
  const fg = (x: number) => 760 + 16 * Math.sin(x / 120) - 40 * Math.exp(-(((x - 120) / 230) ** 2)) - 34 * Math.exp(-(((x - 1360) / 200) ** 2)) + 70 * Math.exp(-(((x - 660) / 150) ** 2))
  F.polys(band({ top: fg, x0: -20, x1: 1460, bottom: 812, step: 34, seed: 391, mat: 'g', depth: 12, noise: 34, rim: 60 }))
  F.polys(dome({ cx: 420, base: 790, w: 62, h: 40, seed: 401, mat: 'r', step: 18 }))
  F.polys(dome({ cx: 478, base: 796, w: 34, h: 22, seed: 402, mat: 's', step: 12 }))
  F.polys(dome({ cx: 1240, base: 778, w: 48, h: 32, seed: 403, mat: 'r', step: 16 }))
  F.raw(signpost(545, 772))
  const r = mulberry(411)
  for (let i = 0; i < 46; i++) {
    const x = r() * 1440
    if (x > 500 && x < 860) continue
    const y = fg(x) + 16 + r() * 30
    F.polys(fan(x, y, 4, 16 + r() * 22, 1.7, 3, 'e', 420 + i))
  }
  for (let i = 0; i < 40; i++) {
    const x = r() * 1440
    if (x > 500 && x < 860) continue
    const y = fg(x) + 10 + r() * 34
    F.raw(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2.2 + r() * 1.6).toFixed(1)}" fill="${i % 3 ? '#fbf3e4' : '#f6b93f'}"/>`)
  }
  for (let i = 0; i < 6; i++) F.polys(lupin(300 + i * 26 + r() * 14, 808, 70 + r() * 56, 470 + i))
  for (let i = 0; i < 4; i++) F.polys(lupin(1150 + i * 30 + r() * 14, 808, 80 + r() * 50, 480 + i))
  F.polys(fan(225, 815, 6, 100, 2.0, 11, 'o', 491))
  F.polys(fan(1105, 815, 5, 84, 1.9, 10, 'o', 492))
  F.polys(pine(36, 800, 360, 84, 501, 't', 6))
  F.polys(pine(118, 812, 240, 60, 502, 't', 5))
  F.polys(pine(1392, 802, 390, 90, 503, 't', 6))
  F.polys(pine(1312, 816, 230, 56, 504, 't', 5))

  const css = scenes.map((s) => s.S.css()).join('')
  cache = { layers: scenes.map(({ id, className, S }) => ({ id, className, svg: S.svg() })), css }
  return cache
}
