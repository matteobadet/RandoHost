// Petite ligne de cretes pour le pied du menu, meme moteur que le refuge.

import { Scene, band, mountainRange, mulberry, pine } from './lowpoly'

let cache: { svg: string; css: string } | null = null

export function buildCretes() {
  if (cache) return cache
  const S = new Scene()
  const far = mountainRange({
    x0: -6,
    x1: 230,
    base: 98,
    peaks: [
      { x: 58, h: 74, k: 1.05 },
      { x: 160, h: 86, k: 1.15 },
      { x: 212, h: 60, k: 1.1 },
    ],
    jag: 8,
    seed: 611,
    mat: 'f',
    step: 15,
    noise: 5,
  })
  S.polys(far.polys)
  const top = (x: number) => 78 - 9 * Math.sin(x / 34 + 1.2) - 3 * Math.sin(x / 11)
  S.polys(band({ top, x0: -6, x1: 230, bottom: 102, step: 13, seed: 612, mat: 'h', depth: 5, noise: 14, rim: 22 }))
  const r = mulberry(613)
  for (let i = 0; i < 16; i++) {
    const x = 6 + r() * 212
    S.polys(pine(x, top(x) + 7 + r() * 8, 14 + r() * 14, 4 + r() * 3, 620 + i, 't', 3))
  }
  cache = { svg: S.svg(), css: S.css() }
  return cache
}
