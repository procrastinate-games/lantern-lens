import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, randomSource, star } from './Paper.js'
const wood = 0x8a3d32,
  ink = 0x351b31,
  brass = 0xe79a49,
  light = 0xffdb81
export function part(group, geo, material, x, y, z) {
  const m = new T.Mesh(
    geo,
    material.isMaterial || Array.isArray(material)
      ? material
      : new T.MeshLambertMaterial({ color: material }),
  )
  m.position.set(x, y, z)
  group.add(m)
  return m
}
const box = (g, x, y, z, w, h, d, m) => part(g, new T.BoxGeometry(w, h, d), m, x, y, z)
export const ring = (g, x, y, z, r, h, m, r2 = r) => part(g, new T.CylinderGeometry(r, r2, h, 32), m, x, y, z)
const ball = (g, x, y, z, r, m) => part(g, new T.SphereGeometry(r, 16, 10), m, x, y, z)
export function glowMap() {
  const { map, ctx: c } = surface(128, 128)
  const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#fff')
  grad.addColorStop(0.35, '#ffffff6b')
  grad.addColorStop(1, '#ffffff00')
  c.fillStyle = grad
  c.fillRect(0, 0, 128, 128)
  return map
}
function backdrop(scene) {
  const { ctx: c, map } = surface(2400, 1120),
    rand = randomSource()
  c.translate(1200, 560)
  c.scale(80, -80)
  c.fillStyle = '#2c1a32'
  c.fillRect(-15, -7, 30, 14)
  for (let x = -15; x < 15; x += 0.52) {
    c.fillStyle = '#3d2236'
    c.fillRect(x, -7, 0.46, 14)
    for (let y = -4; y < 7; y += 1) star(c, x + 0.23, y, 0.1, '#602e3e')
  }
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    const g = c.createLinearGradient(0, 5, 0, -1)
    g.addColorStop(0, '#1b1848')
    g.addColorStop(0.58, '#414881')
    g.addColorStop(1, '#ba6081')
    c.fillStyle = g
    c.fillRect(5, -1, 5, 6)
    for (let i = 0; i < 95; i++) star(c, 5 + rand() * 5, rand() * 5, rand() * 0.07 + 0.016, '#ffc980')
    if (sign === 1) {
      c.fillStyle = '#ffeaae'
      c.beginPath()
      c.arc(8.36, 2.52, 0.62, 0, 7)
      c.fill()
      c.fillStyle = '#3e437a'
      c.beginPath()
      c.arc(8.59, 2.72, 0.57, 0, 7)
      c.fill()
    }
    for (let j = 0; j < 2; j++) {
      c.fillStyle = j ? '#221837' : '#332957'
      for (let x = 5; x < 9.78; x += 0.35) {
        const h = rand() * 0.9 - j * 0.42
        c.beginPath()
        c.moveTo(x - 0.36, -1)
        c.lineTo(x + 0.17, h + 0.6)
        c.lineTo(x + 0.65, -1)
        c.fill()
        c.fillRect(x, -1, 0.34, 1 + h)
      }
    }
    c.fillStyle = '#24152c'
    c.fillRect(4.8, 1.35, 5.4, 0.15)
    c.fillRect(4.8, 3.8, 5.4, 0.15)
    for (let x = 5; x <= 10; x += 2.5) c.fillRect(x - 0.1, -1, 0.2, 6)
    c.fillStyle = '#732e39'
    c.fillRect(4.7, -1, 5.6, 0.38)
    c.fillStyle = '#cb7147'
    c.fillRect(4.7, -0.7, 5.6, 0.1)
    // Draped strings of tiny lights
    for (let j = 0; j < 22; j++) {
      let x = 2 + j * 0.55,
        y = 4.65 - Math.sin(j * 0.48) * 1.17
      c.strokeStyle = '#d27a55'
      c.lineWidth = 0.024
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 0.55, 4.65 - Math.sin((j + 1) * 0.48) * 1.17)
      c.stroke()
      c.fillStyle = j % 3 ? '#ffc069' : '#ff7770'
      c.beginPath()
      c.arc(x, y - 0.07, 0.084, 0, 7)
      c.fill()
    }
    c.restore()
  }
  const table = c.createLinearGradient(0, -1, 0, -6)
  table.addColorStop(0, '#57273a')
  table.addColorStop(0.36, '#a54b37')
  table.addColorStop(1, '#381e32')
  c.fillStyle = table
  c.fillRect(-15, -7, 30, 6)
  for (let y = -1; y > -7; y -= 0.78) {
    c.fillStyle = '#381c33'
    c.fillRect(-15, y, 30, 0.065)
    c.fillStyle = '#d06846'
    c.fillRect(-15, y - 0.017, 30, 0.017)
    for (let j = 0; j < 190; j++) {
      c.fillStyle = rand() < 0.5 ? '#ffbc5c20' : '#22103233'
      c.fillRect(rand() * 30 - 15, y - rand() * 0.72, rand() * 1.7, 0.016)
    }
  }
  part(scene, new T.PlaneGeometry(30, 14), new T.MeshBasicMaterial({ map }), 0, 0, -4)
}
function batch(scene, g) {
  // Bake the room's nonmoving opaque meshes into one indexed-colour draw.
  g.updateMatrixWorld(true)
  const list = []
  for (const m of g.children) {
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry
    geo.applyMatrix4(m.matrixWorld)
    geo.deleteAttribute('uv')
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) m.material.color.toArray(colors, i)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    list.push(geo)
  }
  scene.add(new T.Mesh(mergeGeometries(list), new T.MeshLambertMaterial({ vertexColors: true })))
  list.forEach((geo) => geo.dispose())
}
export function workshop(scene, map) {
  backdrop(scene)
  const g = new T.Group(),
    lamps = []
  scene.add(new T.HemisphereLight(0xffe6d5, 0xa36ea3, 1.62))
  const key = new T.DirectionalLight(0xffeda9, 2.42)
  key.position.set(-4, 7, 5)
  scene.add(key)
  const rim = new T.DirectionalLight(0xff9a52, 2.25)
  rim.position.set(1, 4, -3)
  scene.add(rim)
  const fill = new T.DirectionalLight(0x9be1ff, 1.08)
  fill.position.set(5, 2, 2)
  scene.add(fill)
  const beam = (x, y, z, w, h, color, opacity) => {
    const m = part(
      scene,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        opacity,
        depthWrite: false,
        color,
        blending: T.AdditiveBlending,
      }),
      x,
      y,
      z,
    )
    return m
  }
  beam(0, 1, -1, 17, 12, 0xff8430, 0.51)
  beam(0, -2.36, -1, 12, 4, 0xff9023, 0.52)
  for (const side of [-1, 1]) {
    const x = 4.08 * side
    box(g, x, 1.54, 0, 0.4, 5.72, 0.38, ink)
    box(g, x, 1.54, 0.22, 0.24, 5.56, 0.12, wood)
    box(g, x - side * 0.1, 1.54, 0.3, 0.045, 5.34, 0.04, brass)
    for (const y of [-1.06, -0.72, 3.89, 4.16]) ring(g, x, y, 0, 0.28, 0.14, brass)
    for (const y of [3.75, -0.53])
      box(g, x - side * 0.06, y, 0.33, 0.2, 0.2, 0.06, light).rotation.z = Math.PI / 4
    for (const y of [-0.8, 4.05]) {
      box(g, 0, y, 0.016, 8.7, 0.26, 0.38, wood)
      box(g, 0, y + 0.045, 0.22, 8.5, 0.052, 0.04, brass)
      ball(g, 4.4 * side, y, 0.04, 0.16, light)
    }
    // Paper lanterns on braided cords
    for (const [lx, ly, scale] of [
      [5.84, side === 1 ? 1.57 : 1.9, 1],
      [9.85, 2.69, 0.67],
      [4.51, side === 1 ? 2.67 : 2.94, 0.48],
    ]) {
      const u = side * lx,
        l = scale
      ring(g, u, ly + 4.4, -0.2, 0.032, 8.8, brass)
      const points = [
        [0.35, -1],
        [0.56, -0.88],
        [0.77, -0.56],
        [0.86, 0],
        [0.77, 0.56],
        [0.56, 0.88],
        [0.35, 1],
      ].map(([r, y]) => new T.Vector2(r * l, y * l))
      const mat = new T.MeshBasicMaterial({ color: 0xff6937 })
      part(scene, new T.LatheGeometry(points, 24), mat, u, ly, -0.2)
      for (const v of [-1, 1]) {
        ring(g, u, ly + v * l, -0.2, 0.44 * l, 0.21 * l, ink)
        ring(g, u, ly + v * 0.93 * l, -0.2, 0.46 * l, 0.07 * l, brass)
      }
      for (const y of [-0.76, -0.55, -0.3, 0, 0.3, 0.55, 0.76]) {
        const rad = 0.86 - Math.abs(y) * 0.16 - Math.max(0, Math.abs(y) - 0.55) * 0.48
        ring(g, u, ly + y * l, -0.2, (rad + 0.018) * l, 0.023 * l, 0xb43724)
      }
      ring(g, u, ly - 1.42 * l, -0.2, 0.037 * l, 0.74 * l, brass)
      ball(g, u, ly - 1.3 * l, -0.2, 0.135 * l, light)
      ring(g, u, ly - 1.9 * l, -0.2, 0.07 * l, 0.65 * l, 0xce3437, 0.16 * l)
      lamps.push(beam(u, ly, 0.85, 2.45 * l, 2.82 * l, 0xffcd6b, 0.9))
      beam(u, ly, 0.9, 5.4 * l, 5.4 * l, 0xff5420, 0.42)
    }
    // Stacked folios and a faceted jade plant
    for (let i = 0; i < 3; i++) {
      const x = side * (7.2 + i * 0.15 + (side === 1 ? 0.37 : 0)),
        y = -2.51 + 0.36 * i
      box(g, x, y, 0, 2.31, 0.27, 1, 0xefaf6c)
      for (const v of [-1, 1])
        box(g, x, y + v * 0.155, 0, 2.49, 0.072, 1.2, [0x235562, 0xae4138, 0x623b66][i])
      box(g, x + 0.74 * side, y, 0.56, 0.27, 0.39, 0.2, brass)
    }
    const p = side === 1 ? 7.66 : -7.18
    ring(g, p, -1.13, 0, 0.53, 0.73, 0x227e81, 0.35)
    ring(g, p, -0.81, 0, 0.59, 0.13, brass)
    for (let i = -3; i <= 3; i++) {
      const leaf = part(
        g,
        new T.OctahedronGeometry(1, 0),
        i % 2 ? 0x2d8465 : 0x61b77e,
        p + i * 0.2,
        -0.26 - Math.abs(i) * 0.1,
        0.1 + Math.abs(i) * 0.08,
      )
      leaf.scale.set(0.205, 0.93, 0.21)
      leaf.rotation.z = -i * 0.39
      leaf.rotation.y = i
    }
    // Small wax candles on copper saucers
    for (const [a, b, size] of [
      [4.92, -2.24, 0.7],
      [5.74, -2.8, 0.47],
      [8.93, -3.14, 0.6],
    ]) {
      const x = side * a,
        y = b + size
      ring(g, x, b, 0.3, size * 0.82, 0.14, brass)
      ring(g, x, b + size * 0.5, 0.3, 0.39 * size, size, 0xffcc79)
      const f = ball(g, x, y + 0.2, 0.32, 0.115, light)
      f.scale.y = 1.94
      lamps.push(beam(x, y + 0.2, 0.65, 1.9, 2.3, 0xffbc48, 0.9))
    }
  }
  batch(scene, g)
  return lamps
}
