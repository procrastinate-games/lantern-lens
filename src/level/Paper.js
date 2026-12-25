import { CanvasTexture, SRGBColorSpace, LinearFilter } from 'three'
import { project } from '../gameplay/Projection.js'
import { COLORS } from '../core/Constants.js'

export function surface(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = LinearFilter
  return { map, ctx: canvas.getContext('2d') }
}
export function randomSource(seed = 3421) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
export function star(ctx, x, y, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const k = (i * Math.PI) / 4,
      d = i % 2 ? r * 0.29 : r
    ctx.lineTo(x + Math.cos(k) * d * 0.77, y + Math.sin(k) * d)
  }
  ctx.closePath()
  ctx.fill()
}
export class Paper {
  constructor() {
    const { map, ctx } = surface(1200, 720)
    this.map = map
    this.ctx = ctx
    const c = (this.base = surface(1200, 720).ctx)
    const g = c.createRadialGradient(600, 330, 50, 600, 330, 735)
    g.addColorStop(0, '#fff7ce')
    g.addColorStop(0.67, '#ffde91')
    g.addColorStop(1, '#da7838')
    c.fillStyle = g
    c.fillRect(0, 0, 1200, 720)
    const rand = randomSource()
    for (let i = 0; i < 30000; i++) {
      c.fillStyle = i % 2 ? '#7734110b' : '#ffffff21'
      c.fillRect(rand() * 1200, rand() * 720, rand() * 4 + 1, rand() * 3 + 1)
    }
    for (let n = 0; n < 4; n++) {
      c.save()
      c.translate(n % 2 ? 1200 : 0, n > 1 ? 720 : 0)
      c.scale(n % 2 ? -1 : 1, n > 1 ? -1 : 1)
      c.strokeStyle = '#9f4b2977'
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(28, 365)
      c.lineTo(28, 86)
      c.lineTo(86, 28)
      c.lineTo(605, 28)
      c.stroke()
      c.beginPath()
      c.moveTo(55, 184)
      c.lineTo(55, 129)
      c.lineTo(129, 55)
      c.lineTo(184, 55)
      c.stroke()
      star(c, 58, 58, 26, '#9f4b2999')
      star(c, 121, 122, 16, '#a3452355')
      star(c, 158, 150, 9, '#a3452355')
      c.restore()
    }
    for (const direction of [0, 1]) {
      c.save()
      c.translate(direction ? 1200 : 0, direction ? 50 : -40)
      c.scale(direction ? -1 : 1, 1)
      c.fillStyle = '#fffbda66'
      for (const [x, y, w] of [
        [56, 382, 121],
        [100, 360, 127],
        [151, 339, 124],
        [191, 317, 46],
        [227, 360, 100],
        [120, 407, 90],
      ]) {
        c.beginPath()
        c.roundRect(x, y, w, 12, 9)
        c.fill()
      }
      star(c, 142, 282, 25, '#ed984e')
      star(c, 209, 248, 14, '#ed984e')
      c.restore()
    }
  }
  paint(pieces, angles, index, solved) {
    const c = this.ctx
    c.drawImage(this.base.canvas, 0, 0)
    const path = (polygons) => {
      const p = new Path2D()
      for (const poly of polygons) {
        poly.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](600 + x * 100, 360 - y * 100))
        p.closePath()
      }
      return p
    }
    const goal = path(pieces.map((p) => project(p, p.end)))
    const shadows = pieces.map((p, i) => project(p, 0, ...angles[i]))
    const live = path(shadows)
    c.save()
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.fillStyle = '#f9b555'
    c.fill(goal)
    c.save()
    c.clip(goal)
    c.strokeStyle = '#fff4c044'
    c.lineWidth = 9
    for (let i = -720; i < 1200; i += 30) {
      c.beginPath()
      c.moveTo(i, 0)
      c.lineTo(i + 720, 720)
      c.stroke()
    }
    c.restore()
    c.shadowColor = '#842b2355'
    c.shadowBlur = 15
    c.fillStyle = '#ce5443'
    c.fill(live)
    c.shadowBlur = 0
    c.save()
    c.clip(goal)
    const ink = c.createLinearGradient(0, 100, 0, 620)
    ink.addColorStop(0, solved ? '#217362' : '#43283e')
    ink.addColorStop(1, solved ? '#143d41' : '#241c32')
    c.fillStyle = ink
    c.fill(live)
    c.restore()
    if (!solved) {
      c.strokeStyle = COLORS[index]
      c.lineWidth = 9
      c.stroke(path([shadows[index]]))
      c.setLineDash([17, 15])
      c.lineWidth = 12
      c.strokeStyle = '#ffe9ad'
      c.stroke(goal)
      c.lineWidth = 7
      c.strokeStyle = '#6b2b30'
      c.stroke(goal)
    } else {
      c.lineWidth = 6
      c.strokeStyle = '#fff4bb'
      c.stroke(goal)
      for (let i = 0; i < 7; i++)
        star(c, 600 + (-1) ** i * (315 + i * 28), 160 + ((i * 137) % 400), 18 + ((i * 7) % 23), 'white')
    }
    c.restore()
    this.map.needsUpdate = true
  }
}
