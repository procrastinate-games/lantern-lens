import { GAME, HALF_PI } from '../core/Constants.js'
const cross = ([x, y], [a, b], [u, v]) => (a - x) * (v - y) - (b - y) * (u - x)
function hull(points) {
  const half = (order) => {
    const out = []
    for (const p of order) {
      while (out.length >= 2 && cross(out.at(-2), out.at(-1), p) <= GAME.epsilon) out.pop()
      out.push(p)
    }
    out.pop()
    return out
  }
  points.sort(([x, y], [a, b]) => x - a || y - b)
  return [...half(points), ...half(points.reverse())]
}
// Orthographic projection after Ry then Rz, also used during the animated snap.
export function project(p, pose, roll = (pose & 3) * HALF_PI, tilt = (pose >> 2) * HALF_PI) {
  const c = Math.cos(roll),
    s = Math.sin(roll),
    u = Math.cos(tilt),
    v = Math.sin(tilt)
  return hull(
    p.face.flatMap(([x, y]) =>
      [-1, 1].map((side) => {
        const a = x * u + (side * p.depth * v) / 2
        return [p.x + a * c - y * s, p.y + a * s + y * c].map((t) => Math.round(t * 1e8) / 1e8)
      }),
    ),
  )
}
// Sutherland-Hodgman clipping. All operands and their intersections are convex.
function clip(poly, bounds) {
  for (let i = 0; i < bounds.length && poly.length; i++) {
    const a = bounds[i],
      b = bounds[(i + 1) % bounds.length],
      result = []
    let prev = poly.at(-1),
      d = cross(a, b, prev)
    for (const point of poly) {
      const e = cross(a, b, point)
      if (d < 0 !== e < 0) result.push(prev.map((x, j) => x + ((point[j] - x) * d) / (d - e)))
      if (e >= 0) result.push(point)
      prev = point
      d = e
    }
    poly = result
  }
  return poly
}
function area(poly) {
  return (
    Math.abs(
      poly.reduce((sum, [x, y], i) => {
        const [a, b] = poly[(i + 1) % poly.length]
        return sum + x * b - y * a
      }, 0),
    ) / 2
  )
}
// Inclusion-exclusion over at most six polygons.
function union(polys, from = 0, region = null) {
  let total = 0
  for (let i = from; i < polys.length; i++) {
    const p = region ? clip(region, polys[i]) : polys[i],
      a = area(p)
    if (a > GAME.epsilon) total += a - union(polys, i + 1, p)
  }
  return total
}
export function measure(pieces, poses) {
  const target = pieces.map((p) => project(p, p.end)),
    actual = pieces.map((p, i) => project(p, poses[i]))
  const full = union([...target, ...actual])
  const overlap = union(target) + union(actual) - full
  return full - overlap < GAME.epsilon ? 100 : Math.min(99, Math.max(0, Math.round((100 * overlap) / full)))
}
export function move(p, action) {
  if (action === 'flip') return p ^ 4
  return (p & 4) | (p + (action === 'left' ? 1 : 3)) % 4
}
export function distance(a, b) {
  return a.reduce((sum, p, i) => {
    const d = (p - b[i]) & 3
    return sum + Math.min(d, 4 - d) + ((p ^ b[i]) >> 2)
  }, 0)
}
const solutions = new WeakMap()
export function hint(pieces, poses) {
  if (!solutions.has(pieces)) {
    const wins = []
    for (let k = 0; k < 8 ** pieces.length; k++) {
      const trial = pieces.map((_, j) => (k >> (3 * j)) & 7)
      if (measure(pieces, trial) === 100) wins.push(trial)
    }
    solutions.set(pieces, wins)
  }
  const nearest = solutions.get(pieces).reduce((a, b) => (distance(a, poses) <= distance(b, poses) ? a : b))
  const index = poses.findIndex((v, i) => nearest[i] !== v)
  if (index < 0) return null
  const delta = poses[index] ^ nearest[index]
  const action = delta & 4 ? 'flip' : ((nearest[index] - poses[index]) & 3) === 3 ? 'right' : 'left'
  return { index, action }
}
