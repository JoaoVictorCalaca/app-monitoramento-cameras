// Cenas desenhadas em <canvas> para a demo estática: portaria, estacionamento, escritório, galpão e perímetro noturno.
// O fundo de cada câmera é desenhado uma vez (fica num canvas à parte); a cada quadro só se desenham as pessoas/veículos,
// o ruído de sensor, o tom de câmera e a legenda (nome + data/hora), como numa câmera de segurança de verdade.

export type Kind = 'entrance' | 'parking' | 'office' | 'warehouse' | 'perimeter'
const KINDS: Kind[] = ['entrance', 'parking', 'office', 'warehouse', 'perimeter']

export function kindOf(name: string, seed: number): Kind {
  const n = name.toLowerCase()
  if (/estacion|rampa|cancela/.test(n)) return 'parking'
  if (/sala|open|copa|corredor|escrit/.test(n)) return 'office'
  if (/doca|estoque|galp/.test(n)) return 'warehouse'
  if (/per[ií]metro|muro|cerca/.test(n)) return 'perimeter'
  if (/portaria|port[aã]o|recep|catraca|entrada/.test(n)) return 'entrance'
  return KINDS[seed % KINDS.length]
}

type Ctx = CanvasRenderingContext2D
const mulberry = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h)
}
function ell(c: Ctx, x: number, y: number, rx: number, ry: number) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2) }
function vgrad(c: Ctx, y0: number, y1: number, a: string, b: string) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g }

// linhas de piso em perspectiva (fuga em vx, horizonte em hy)
function floorGrid(c: Ctx, w: number, h: number, hy: number, color: string, cols: number, rows: number, vx = 0.5) {
  c.strokeStyle = color; c.lineWidth = Math.max(1, h / 360)
  for (let i = -cols; i <= cols; i++) {
    const bx = w * vx + i * (w / cols) * 0.8
    c.beginPath(); c.moveTo(w * vx, hy); c.lineTo(w * vx + (bx - w * vx) * 3, h * 1.4); c.stroke()
  }
  for (let k = 1; k <= rows; k++) { const y = hy + (h - hy) * Math.pow(k / rows, 2.1); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
}

function glow(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2)
}

// ---------- figuras ----------
const SHIRTS = ['#c0392b', '#2e86c1', '#27ae60', '#8e44ad', '#e67e22', '#34495e', '#16a085', '#d35400']
const PANTS = ['#2c3e50', '#3b3b4f', '#4a4036', '#1f2d3a']
const SKINS = ['#e0ac84', '#c68642', '#8d5524', '#f1c27d']

function person(c: Ctx, x: number, gy: number, H: number, shirt: string, pants: string, skin: string, phase: number, vest = false) {
  const s = H / 100, sw = Math.sin(phase)
  c.fillStyle = 'rgba(0,0,0,.28)'; ell(c, x, gy, 17 * s, 4.5 * s); c.fill()
  c.fillStyle = pants
  rr(c, x - 9 * s + sw * 7 * s, gy - 46 * s, 8 * s, 46 * s, 3 * s); c.fill()
  rr(c, x + 1 * s - sw * 7 * s, gy - 46 * s, 8 * s, 46 * s, 3 * s); c.fill()
  c.fillStyle = '#15181c'
  rr(c, x - 10 * s + sw * 8 * s, gy - 4 * s, 11 * s, 4 * s, 2 * s); c.fill()
  rr(c, x + 0 * s - sw * 8 * s, gy - 4 * s, 11 * s, 4 * s, 2 * s); c.fill()
  c.fillStyle = shirt
  rr(c, x - 12 * s - sw * 5 * s, gy - 82 * s, 5 * s, 34 * s, 2.5 * s); c.fill()
  rr(c, x + 7 * s + sw * 5 * s, gy - 82 * s, 5 * s, 34 * s, 2.5 * s); c.fill()
  rr(c, x - 12 * s, gy - 86 * s, 24 * s, 44 * s, 6 * s); c.fill()
  if (vest) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - 12 * s, gy - 70 * s, 24 * s, 3.5 * s); c.fillRect(x - 12 * s, gy - 58 * s, 24 * s, 3.5 * s) }
  c.fillStyle = skin; rr(c, x - 3 * s, gy - 92 * s, 6 * s, 8 * s, 2 * s); c.fill()
  ell(c, x, gy - 98 * s, 8 * s, 9 * s); c.fill()
  c.fillStyle = vest ? '#f2f2f2' : '#2b211c'
  c.beginPath(); c.ellipse(x, gy - 101 * s, 8.4 * s, 6.6 * s, 0, Math.PI, Math.PI * 2); c.fill()
}

function sitting(c: Ctx, x: number, y: number, H: number, shirt: string, skin: string) {
  const s = H / 100
  c.fillStyle = shirt; rr(c, x - 12 * s, y - 40 * s, 24 * s, 42 * s, 6 * s); c.fill()
  c.fillStyle = skin; ell(c, x, y - 52 * s, 8 * s, 9 * s); c.fill()
  c.fillStyle = '#2b211c'; c.beginPath(); c.ellipse(x, y - 55 * s, 8.4 * s, 6.6 * s, 0, Math.PI, Math.PI * 2); c.fill()
}

function car(c: Ctx, x: number, gy: number, L: number, body: string, dir: 1 | -1) {
  c.save(); c.translate(x, gy); c.scale(dir, 1)
  c.fillStyle = 'rgba(0,0,0,.35)'; ell(c, 0, 0, L * 0.52, L * 0.07); c.fill()
  c.fillStyle = body; rr(c, -L / 2, -L * 0.3, L, L * 0.22, L * 0.05); c.fill()                  // carroceria
  rr(c, -L * 0.3, -L * 0.5, L * 0.58, L * 0.26, L * 0.09); c.fill()                              // cabine
  c.fillStyle = '#9fc4dd'; rr(c, -L * 0.26, -L * 0.46, L * 0.24, L * 0.19, L * 0.04); c.fill(); rr(c, 0, -L * 0.46, L * 0.24, L * 0.19, L * 0.04); c.fill()
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-L / 2, -L * 0.2, L, L * 0.02)
  c.fillStyle = '#fff3b0'; rr(c, L * 0.45, -L * 0.27, L * 0.05, L * 0.05, 2); c.fill()
  c.fillStyle = '#c0392b'; rr(c, -L * 0.5, -L * 0.27, L * 0.03, L * 0.05, 2); c.fill()
  for (const wx of [-L * 0.3, L * 0.3]) { c.fillStyle = '#111'; ell(c, wx, -L * 0.06, L * 0.08, L * 0.08); c.fill(); c.fillStyle = '#8a8f95'; ell(c, wx, -L * 0.06, L * 0.035, L * 0.035); c.fill() }
  c.restore()
}

function forklift(c: Ctx, x: number, gy: number, L: number, dir: 1 | -1) {
  c.save(); c.translate(x, gy); c.scale(dir, 1)
  c.fillStyle = 'rgba(0,0,0,.3)'; ell(c, 0, 0, L * 0.5, L * 0.06); c.fill()
  c.fillStyle = '#f2a900'; rr(c, -L * 0.45, -L * 0.34, L * 0.62, L * 0.22, L * 0.04); c.fill()
  c.fillStyle = '#222'; c.fillRect(-L * 0.4, -L * 0.62, L * 0.04, L * 0.3); c.fillRect(L * 0.1, -L * 0.62, L * 0.04, L * 0.3)       // gaiola
  c.fillRect(-L * 0.4, -L * 0.64, L * 0.54, L * 0.03)
  c.fillStyle = '#333'; c.fillRect(L * 0.22, -L * 0.8, L * 0.05, L * 0.8); c.fillRect(L * 0.27, -L * 0.1, L * 0.3, L * 0.03)       // mastro e garfos
  c.fillStyle = '#b98b5a'; c.fillRect(L * 0.3, -L * 0.28, L * 0.22, L * 0.18)                                                      // caixa
  c.fillStyle = '#111'; ell(c, -L * 0.28, -L * 0.07, L * 0.08, L * 0.08); c.fill(); ell(c, L * 0.08, -L * 0.07, L * 0.06, L * 0.06); c.fill()
  c.restore()
}

// ---------- fundos ----------
type Actor = (c: Ctx, t: number) => void
type Scene = { bg: HTMLCanvasElement; actors: Actor; ir: boolean; flicker?: (c: Ctx, t: number) => void }

function sceneEntrance(w: number, h: number, r: () => number): Scene {
  const bg = mk(w, h), c = bg.getContext('2d')!, hy = h * 0.47
  c.fillStyle = vgrad(c, 0, hy, '#d4d8dd', '#b9bfc7'); c.fillRect(0, 0, w, hy)
  c.fillStyle = '#9aa1a9'; c.fillRect(0, hy - h * 0.02, w, h * 0.02)
  c.fillStyle = '#f7f7f0'; for (let i = 0; i < 5; i++) c.fillRect(w * (0.1 + i * 0.2), 0, w * 0.08, h * 0.025)           // luminárias
  const dx = w * 0.36, dw = w * 0.28
  const g = c.createLinearGradient(0, h * 0.1, 0, hy); g.addColorStop(0, '#f6fbff'); g.addColorStop(1, '#c4def0')
  c.fillStyle = g; c.fillRect(dx, h * 0.1, dw, hy - h * 0.1)                                                                 // porta de vidro com a rua ao fundo
  c.fillStyle = 'rgba(70,110,60,.55)'; c.fillRect(dx, hy - h * 0.1, dw, h * 0.1)
  c.strokeStyle = '#4b5560'; c.lineWidth = h * 0.012; c.strokeRect(dx, h * 0.1, dw, hy - h * 0.1)
  c.beginPath(); c.moveTo(dx + dw / 2, h * 0.1); c.lineTo(dx + dw / 2, hy); c.stroke()
  c.fillStyle = '#4b5560'; c.fillRect(dx + dw * 0.44, hy * 0.55, dw * 0.03, h * 0.08); c.fillRect(dx + dw * 0.53, hy * 0.55, dw * 0.03, h * 0.08)
  c.fillStyle = vgrad(c, hy, h, '#a3a9af', '#d2d6da'); c.fillRect(0, hy, w, h - hy)
  floorGrid(c, w, h, hy, 'rgba(0,0,0,.10)', 7, 9)
  const refl = c.createLinearGradient(0, hy, 0, h); refl.addColorStop(0, 'rgba(255,255,255,.35)'); refl.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = refl; c.beginPath(); c.moveTo(dx, hy); c.lineTo(dx + dw, hy); c.lineTo(w * 0.8, h); c.lineTo(w * 0.2, h); c.fill()
  const left = r() < 0.5, deskX = left ? w * 0.03 : w * 0.7
  c.fillStyle = '#6f5238'; rr(c, deskX, hy - h * 0.08, w * 0.27, h * 0.16, 4); c.fill()                                     // balcão
  c.fillStyle = '#9a7650'; c.fillRect(deskX, hy - h * 0.08, w * 0.27, h * 0.025)
  c.fillStyle = '#1b2430'; c.fillRect(deskX + w * 0.1, hy - h * 0.14, w * 0.07, h * 0.055)                                   // monitor
  c.fillStyle = '#2f6f3a'; ell(c, left ? w * 0.9 : w * 0.1, hy - h * 0.02, w * 0.04, h * 0.1); c.fill()                      // planta
  c.fillStyle = '#5a3a24'; c.fillRect((left ? w * 0.9 : w * 0.1) - w * 0.015, hy + h * 0.02, w * 0.03, h * 0.05)
  const walkers = [0, 1, 2].map(() => ({ sp: (0.05 + r() * 0.07) * (r() < 0.5 ? 1 : -1), off: r(), gy: hy + (h - hy) * (0.35 + r() * 0.55), shirt: SHIRTS[(r() * 8) | 0], pants: PANTS[(r() * 4) | 0], skin: SKINS[(r() * 4) | 0] }))
  const actors: Actor = (cx, t) => {
    for (const p of [...walkers].sort((a, b) => a.gy - b.gy)) {
      const span = w * 1.3, x = (((t * p.sp + p.off) % 1) + 1) % 1 * span - w * 0.15
      person(cx, p.sp > 0 ? x : span - x - w * 0.3, p.gy, (p.gy - hy) * 1.45, p.shirt, p.pants, p.skin, t * 5 + p.off * 9)
    }
  }
  return { bg, actors, ir: false }
}

function sceneParking(w: number, h: number, r: () => number): Scene {
  const bg = mk(w, h), c = bg.getContext('2d')!, hy = h * 0.46
  c.fillStyle = vgrad(c, 0, hy, '#1b1f23', '#6c7279'); c.fillRect(0, 0, w, hy)
  for (let i = 0; i < 3; i++) { const y = h * (0.03 + i * 0.07), pw = w * (0.5 - i * 0.12); c.fillStyle = 'rgba(240,248,255,.9)'; c.fillRect(w / 2 - pw / 2, y, pw, h * 0.012) }   // calhas de luz
  c.fillStyle = '#e9f1f6'; c.fillRect(w * 0.43, h * 0.2, w * 0.14, hy - h * 0.2); glow(c, w * 0.5, hy - h * 0.1, w * 0.2, 'rgba(255,255,255,.5)')           // saída
  for (const px of [0.08, 0.3, 0.7, 0.92]) {
    const pw = w * 0.05
    c.fillStyle = '#8b9096'; c.fillRect(w * px - pw / 2, 0, pw, hy + h * 0.02)
    c.fillStyle = '#7a7f85'; c.fillRect(w * px + pw * 0.2, 0, pw * 0.3, hy + h * 0.02)
    for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#e8c20a' : '#1b1b1b'; c.fillRect(w * px - pw / 2, hy - h * 0.12 + k * h * 0.035, pw, h * 0.035) }
  }
  c.fillStyle = vgrad(c, hy, h, '#33373b', '#4b4f54'); c.fillRect(0, hy, w, h - hy)
  floorGrid(c, w, h, hy, 'rgba(255,255,255,.34)', 5, 0)
  c.strokeStyle = 'rgba(232,194,10,.55)'; c.lineWidth = h * 0.006; c.setLineDash([h * 0.04, h * 0.03])
  c.beginPath(); c.moveTo(0, hy + (h - hy) * 0.62); c.lineTo(w, hy + (h - hy) * 0.62); c.stroke(); c.setLineDash([])
  const colors = ['#c0392b', '#ecf0f1', '#2c3e50', '#7f8c8d', '#2e86c1', '#f1c40f']
  for (let i = 0; i < 6; i++) if (r() < 0.75) car(c, w * (0.12 + i * 0.15), hy + h * 0.09, w * 0.1, colors[(r() * 6) | 0], r() < 0.5 ? 1 : -1)
  const movers = [0, 1].map((i) => ({ sp: (0.025 + r() * 0.02) * (i ? -1 : 1), off: r(), color: colors[(r() * 6) | 0], gy: h * (i ? 0.97 : 0.85), L: w * (i ? 0.36 : 0.26) }))
  const actors: Actor = (cx, t) => {
    for (const m of movers) {
      const span = w + m.L * 2, x = ((((t * m.sp + m.off) % 1) + 1) % 1) * span - m.L
      car(cx, m.sp > 0 ? x : span - x - m.L, m.gy, m.L, m.color, m.sp > 0 ? 1 : -1)
    }
  }
  return { bg, actors, ir: false }
}

function sceneOffice(w: number, h: number, r: () => number): Scene {
  const bg = mk(w, h), c = bg.getContext('2d')!, hy = h * 0.5
  c.fillStyle = '#e9ebee'; c.fillRect(0, 0, w, h * 0.16)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { c.fillStyle = '#fffdf2'; c.fillRect(w * (0.08 + i * 0.23), h * (0.02 + j * 0.06), w * 0.16, h * 0.035) }
  c.fillStyle = vgrad(c, h * 0.16, hy, '#dcdfe3', '#c8ccd2'); c.fillRect(0, h * 0.16, w, hy - h * 0.16)
  for (let i = 0; i < 3; i++) {
    const x = w * (0.08 + i * 0.3), g = c.createLinearGradient(0, h * 0.2, 0, hy); g.addColorStop(0, '#9fd3f5'); g.addColorStop(1, '#e8f6ff')
    c.fillStyle = g; c.fillRect(x, h * 0.2, w * 0.24, hy - h * 0.24)
    c.strokeStyle = '#8b939c'; c.lineWidth = h * 0.01; c.strokeRect(x, h * 0.2, w * 0.24, hy - h * 0.24)
    c.beginPath(); c.moveTo(x + w * 0.12, h * 0.2); c.lineTo(x + w * 0.12, hy - h * 0.04); c.stroke()
  }
  c.fillStyle = vgrad(c, hy, h, '#6a7280', '#8e97a4'); c.fillRect(0, hy, w, h - hy)
  floorGrid(c, w, h, hy, 'rgba(0,0,0,.08)', 6, 8)
  const screens: [number, number, number][] = []
  const row = (gy: number, scale: number, n: number) => {
    const dw = w * 0.17 * scale, step = w / n
    for (let i = 0; i < n; i++) {
      const x = step * (i + 0.5), sy = gy
      c.fillStyle = '#2b2f36'; rr(c, x - dw * 0.12, sy - dw * 0.55, dw * 0.24, dw * 0.35, 6 * scale); c.fill()                // cadeira
      if (r() < 0.55) sitting(c, x, sy - dw * 0.18, dw * 0.55, SHIRTS[(r() * 8) | 0], SKINS[(r() * 4) | 0])
      c.fillStyle = '#c9a77c'; rr(c, x - dw / 2, sy - dw * 0.22, dw, dw * 0.12, 3); c.fill()                                    // mesa
      c.fillStyle = '#a98a62'; c.fillRect(x - dw / 2, sy - dw * 0.1, dw, dw * 0.05)
      c.fillStyle = '#16191e'; rr(c, x - dw * 0.18, sy - dw * 0.52, dw * 0.36, dw * 0.26, 3); c.fill()
      screens.push([x - dw * 0.16, sy - dw * 0.5, dw * 0.32])
    }
  }
  row(hy + h * 0.1, 0.55, 6)
  row(h * 0.99, 1.15, 4)
  const p = { sp: 0.04 * (r() < 0.5 ? 1 : -1), off: r(), shirt: SHIRTS[(r() * 8) | 0], pants: PANTS[(r() * 4) | 0], skin: SKINS[(r() * 4) | 0], gy: hy + (h - hy) * 0.5 }
  const actors: Actor = (cx, t) => {
    const span = w * 1.3, x = ((((t * p.sp + p.off) % 1) + 1) % 1) * span - w * 0.15
    person(cx, p.sp > 0 ? x : span - x - w * 0.3, p.gy, (p.gy - hy) * 1.5, p.shirt, p.pants, p.skin, t * 5)
  }
  const flicker = (cx: Ctx, t: number) => { screens.forEach(([x, y, sw], i) => { cx.fillStyle = `rgba(${120 + 60 * Math.sin(t * 2 + i)},${190},255,.85)`; cx.fillRect(x, y, sw, sw * 0.62) }) }
  return { bg, actors, ir: false, flicker }
}

function sceneWarehouse(w: number, h: number, r: () => number): Scene {
  const bg = mk(w, h), c = bg.getContext('2d')!, hy = h * 0.5
  c.fillStyle = vgrad(c, 0, hy, '#20252b', '#7e858c'); c.fillRect(0, 0, w, hy)
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = h * 0.006
  for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(w * (i / 8), 0); c.lineTo(w * (i / 8), h * 0.12); c.stroke() }
  c.beginPath(); c.moveTo(0, h * 0.06); c.lineTo(w, h * 0.06); c.stroke()
  const rackTop = h * 0.14, rackH = hy - rackTop
  for (let side = 0; side < 2; side++) {
    const x0 = side ? w * 0.55 : w * 0.03, rw = w * 0.42
    for (let lvl = 0; lvl < 4; lvl++) {
      const y = rackTop + (rackH / 4) * lvl, sh = rackH / 4
      c.fillStyle = '#d9822b'; c.fillRect(x0, y + sh - h * 0.012, rw, h * 0.012)
      let x = x0 + 4
      while (x < x0 + rw - w * 0.05) {
        const bw = w * (0.03 + r() * 0.04), bh = sh * (0.5 + r() * 0.4)
        if (r() < 0.82) { c.fillStyle = ['#b98b5a', '#a67c4d', '#c79b68', '#e1e4e6'][(r() * 4) | 0]; c.fillRect(x, y + sh - h * 0.012 - bh, bw, bh); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + bw * 0.45, y + sh - h * 0.012 - bh, bw * 0.1, bh) }
        x += bw + 3
      }
    }
    for (let k = 0; k <= 4; k++) { c.fillStyle = '#2b5fa8'; c.fillRect(x0 + (rw / 4) * k - 3, rackTop, 6, rackH) }
  }
  c.fillStyle = vgrad(c, hy, h, '#7c8288', '#a9aeb3'); c.fillRect(0, hy, w, h - hy)
  c.strokeStyle = 'rgba(242,169,0,.8)'; c.lineWidth = h * 0.012
  for (const e of [-0.12, 0.12]) { c.beginPath(); c.moveTo(w * 0.5 + e * w * 0.05, hy); c.lineTo(w * (0.5 + e * 2.6), h); c.stroke() }
  for (let i = 0; i < 3; i++) { const px = w * (0.18 + r() * 0.64), py = hy + (h - hy) * (0.2 + r() * 0.3), s = (py - hy) / (h - hy) * w * 0.12 + w * 0.03
    c.fillStyle = '#9d7b4f'; c.fillRect(px, py, s, s * 0.18); c.fillStyle = '#b98b5a'; c.fillRect(px + s * 0.05, py - s * 0.45, s * 0.9, s * 0.45) }
  for (const lx of [0.2, 0.5, 0.8]) glow(c, w * lx, h * 0.07, w * 0.18, 'rgba(255,238,170,.45)')
  const f = { sp: 0.03 * (r() < 0.5 ? 1 : -1), off: r() }, wk = { sp: 0.045 * (r() < 0.5 ? 1 : -1), off: r(), gy: hy + (h - hy) * 0.55 }
  const actors: Actor = (cx, t) => {
    const span = w * 1.5
    let x = ((((t * f.sp + f.off) % 1) + 1) % 1) * span - w * 0.25
    forklift(cx, f.sp > 0 ? x : span - x - w * 0.5, h * 0.95, w * 0.3, f.sp > 0 ? 1 : -1)
    x = ((((t * wk.sp + wk.off) % 1) + 1) % 1) * (w * 1.3) - w * 0.15
    person(cx, wk.sp > 0 ? x : w * 1.3 - x - w * 0.3, wk.gy, (wk.gy - hy) * 1.5, '#f2a900', '#2c3e50', SKINS[1], t * 5, true)
  }
  return { bg, actors, ir: false }
}

function scenePerimeter(w: number, h: number, r: () => number): Scene {
  const bg = mk(w, h), c = bg.getContext('2d')!, hy = h * 0.55
  c.fillStyle = vgrad(c, 0, hy, '#04060b', '#27324a'); c.fillRect(0, 0, w, hy)
  c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { c.globalAlpha = 0.3 + r() * 0.6; c.fillRect(r() * w, r() * hy * 0.7, 1.5, 1.5) } c.globalAlpha = 1
  c.fillStyle = '#0b0f17'; let x = 0
  while (x < w) { const bw = w * (0.05 + r() * 0.09), bh = h * (0.1 + r() * 0.2); c.fillRect(x, hy - bh, bw, bh); x += bw + w * 0.01 }
  c.fillStyle = vgrad(c, hy, h, '#0d1410', '#26352a'); c.fillRect(0, hy, w, h - hy)
  const px = w * (r() < 0.5 ? 0.14 : 0.86)
  c.fillStyle = '#10151c'; c.fillRect(px - 3, h * 0.12, 6, hy - h * 0.12 + h * 0.2); c.fillRect(px - w * 0.03, h * 0.12, w * 0.06, 5)
  glow(c, px, h * 0.13, w * 0.35, 'rgba(255,244,200,.9)')
  const pool = c.createRadialGradient(px, hy + h * 0.15, 0, px, hy + h * 0.15, w * 0.45); pool.addColorStop(0, 'rgba(255,240,190,.38)'); pool.addColorStop(1, 'rgba(255,240,190,0)')
  c.fillStyle = pool; c.fillRect(0, hy, w, h - hy)
  c.save(); c.beginPath(); c.rect(0, h * 0.34, w, hy - h * 0.34 + h * 0.08); c.clip()
  c.strokeStyle = 'rgba(210,225,235,.32)'; c.lineWidth = 1
  for (let k = -h; k < w + h; k += h * 0.035) { c.beginPath(); c.moveTo(k, h * 0.34); c.lineTo(k + h * 0.3, hy + h * 0.08); c.stroke(); c.beginPath(); c.moveTo(k, hy + h * 0.08); c.lineTo(k + h * 0.3, h * 0.34); c.stroke() }
  c.restore()
  c.fillStyle = '#12171e'; for (let k = 0; k <= 10; k++) c.fillRect(w * (k / 10) - 3, h * 0.33, 6, hy - h * 0.33 + h * 0.1)
  c.fillRect(0, h * 0.33, w, 5)
  for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(8,14,10,.7)'; ell(c, w * (0.08 + r() * 0.84), hy + h * (0.12 + r() * 0.3), w * 0.035, h * 0.022); c.fill() }
  const g = { sp: 0.03 * (r() < 0.5 ? 1 : -1), off: r(), gy: hy + h * 0.1 }
  const actors: Actor = (cx, t) => {
    const span = w * 1.3, x = ((((t * g.sp + g.off) % 1) + 1) % 1) * span - w * 0.15, px2 = g.sp > 0 ? x : span - x - w * 0.3
    const beam = cx.createLinearGradient(px2, 0, px2 + (g.sp > 0 ? 1 : -1) * w * 0.18, 0)
    beam.addColorStop(0, 'rgba(255,255,230,.35)'); beam.addColorStop(1, 'rgba(255,255,230,0)')
    cx.fillStyle = beam; cx.beginPath(); cx.moveTo(px2, g.gy - h * 0.1); cx.lineTo(px2 + (g.sp > 0 ? 1 : -1) * w * 0.18, g.gy - h * 0.02); cx.lineTo(px2 + (g.sp > 0 ? 1 : -1) * w * 0.18, g.gy + h * 0.04); cx.fill()
    person(cx, px2, g.gy, h * 0.24, '#1d2733', '#121820', '#7a5a45', t * 4)
    cx.fillStyle = 'rgba(255,255,255,.7)'                                                     // insetos em volta do refletor
    for (let i = 0; i < 6; i++) cx.fillRect(px + Math.cos(t * 3 + i * 2) * w * 0.05, h * 0.13 + Math.sin(t * 4 + i) * h * 0.04, 1.5, 1.5)
  }
  return { bg, actors, ir: true }
}

// ---------- pós-processamento comum ----------
let noiseTile: HTMLCanvasElement | null = null
function noise() {
  if (noiseTile) return noiseTile
  const n = mk(192, 192), c = n.getContext('2d')!, im = c.createImageData(192, 192)
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255 }
  c.putImageData(im, 0, 0)
  return (noiseTile = n)
}

export function makeScene(kind: Kind, w: number, h: number, seed: number) {
  const r = mulberry(seed * 7919 + 17)
  const build = { entrance: sceneEntrance, parking: sceneParking, office: sceneOffice, warehouse: sceneWarehouse, perimeter: scenePerimeter }[kind]
  const s = build(w, h, r)
  // vinheta baked no fundo
  const bc = s.bg.getContext('2d')!
  const vg = bc.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.95)
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)')
  bc.fillStyle = vg; bc.fillRect(0, 0, w, h)
  const grain = noise()
  const small = h < 260

  return function draw(c: Ctx, t: number, name: string, when: Date | null) {
    c.globalCompositeOperation = 'source-over'
    c.drawImage(s.bg, 0, 0)
    s.flicker?.(c, t)
    s.actors(c, t)
    if (s.ir) { c.globalCompositeOperation = 'color'; c.fillStyle = '#6fbf86'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over' }
    else { c.fillStyle = 'rgba(40,70,90,.07)'; c.fillRect(0, 0, w, h) }                       // leve tom frio de câmera
    if (!small) {                                                                             // ruído de sensor
      c.save(); c.globalAlpha = s.ir ? 0.16 : 0.07; c.globalCompositeOperation = 'overlay'
      const ox = Math.floor(Math.random() * 192), oy = Math.floor(Math.random() * 192)
      c.translate(-ox, -oy); c.fillStyle = c.createPattern(grain, 'repeat')!; c.fillRect(0, 0, w + 192, h + 192)
      c.restore()
    }
    // legenda (nome e data/hora), como o OSD das câmeras
    const fs = Math.max(8, Math.round(h / 26)), pad = fs / 2
    c.font = `${fs}px ui-monospace, Consolas, monospace`; c.textBaseline = 'top'
    const label = (text: string, x: number, y: number, right = false) => {
      const tw = c.measureText(text).width, lx = right ? x - tw : x
      c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(lx - 4, y - 3, tw + 8, fs + 6)
      c.fillStyle = '#fff'; c.fillText(text, lx, y)
    }
    label(name, pad + 4, pad)
    if (when) label(when.toLocaleDateString('pt-BR') + ' ' + when.toLocaleTimeString('pt-BR'), w - pad - 4, h - fs - pad - 3, true)
  }
}
