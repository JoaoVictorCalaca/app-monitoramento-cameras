// Ao vivo simulado para o build "demo": cada "câmera" é uma cena desenhada num <canvas> (ver scene.ts) e entregue como JPEG, no mesmo formato que o servidor real manda. Um canal por câmera/qualidade, compartilhado.
import type { LiveEvent } from '../live'
import { demoCamera } from './mock'
import { kindOf, makeScene } from './scene'

type Listener = (ev: LiveEvent) => void
type Channel = { subs: Set<Listener>; timer?: ReturnType<typeof setInterval>; stop?: ReturnType<typeof setTimeout>; last?: Blob }

const QUALITY: Record<string, { w: number; fps: number }> = { low: { w: 320, fps: 5 }, sub: { w: 640, fps: 8 }, main: { w: 1280, fps: 12 } }
const channels = new Map<string, Channel>()

function start(key: string, ch: Channel) {
  const [camId, q] = key.split(':')
  const cam = demoCamera(camId)
  if (!cam || cam.demoOffline) {
    setTimeout(() => { for (const fn of ch.subs) fn({ type: 'error', msg: 'Sem sinal: conexão recusada' }) }, 500)
    return
  }
  const Q = QUALITY[q] ?? QUALITY.sub
  const w = Q.w, h = Math.round((w * 9) / 16 / 2) * 2
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const draw = makeScene(kindOf(cam.name, cam.demoSeed), w, h, cam.demoSeed)
  const origin = performance.now()
  let busy = false
  const tick = () => {
    if (busy || document.hidden || !ch.subs.size) return
    busy = true
    draw(ctx, (performance.now() - origin) / 1000 + cam.demoSeed * 10, cam.name, new Date())
    canvas.toBlob((blob) => {
      busy = false
      if (!blob) return
      ch.last = blob
      for (const fn of ch.subs) fn({ type: 'frame', blob })
    }, 'image/jpeg', 0.72)
  }
  setTimeout(tick, 150 + Math.random() * 350) // conexão "demora" um pouco, como no servidor
  ch.timer = setInterval(tick, 1000 / Q.fps)
}

export const mockLive = {
  subscribe(key: string, fn: Listener) {
    let ch = channels.get(key)
    if (!ch) { ch = { subs: new Set() }; channels.set(key, ch); start(key, ch) }
    clearTimeout(ch.stop)
    ch.subs.add(fn)
    if (ch.last) fn({ type: 'frame', blob: ch.last })
    const c = ch
    return () => {
      c.subs.delete(fn)
      if (!c.subs.size) c.stop = setTimeout(() => { clearInterval(c.timer); if (channels.get(key) === c) channels.delete(key) }, 5000)
    }
  },
}
