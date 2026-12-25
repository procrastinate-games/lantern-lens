import * as T from 'three'
import { Paper, randomSource } from './Paper.js'
import { part, ring, workshop, glowMap } from './Workshop.js'
import { VIEW, GAME, HALF_PI, COLORS } from '../core/Constants.js'
import { gameState as s } from '../core/GameState.js'
import { eventBus, Events } from '../core/EventBus.js'

function sculpture(p, index) {
  const root = new T.Group(),
    roll = new T.Group(),
    tilt = new T.Group()
  root.add(roll)
  roll.add(tilt)
  root.rotation.set(0.24, -0.31, 0, 'YXZ')
  const shape = new T.Shape(p.face.map(([x, y]) => new T.Vector2(x, y)))
  const r = Math.max(...p.face.map(([x, y]) => Math.hypot(x, y, p.depth / 2)))
  const scale = (index === 0 && s.level === 0 ? 1.31 : 1.13) / r
  tilt.scale.setScalar(scale)
  const geo = new T.ExtrudeGeometry(shape, {
    depth: p.depth,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.038 / scale,
    bevelThickness: 0.038 / scale,
  })
  geo.translate(0, 0, -p.depth / 2)
  const color = new T.Color(COLORS[index])
  const material = new T.MeshStandardMaterial({
    color,
    roughness: 0.27,
    metalness: 0.18,
    emissive: color,
    emissiveIntensity: 0.07,
  })
  const sides = material.clone()
  sides.color.multiplyScalar(0.57)
  part(tilt, geo, [material, sides], 0, 0, 0)
  const edges = new T.LineSegments(
    new T.EdgesGeometry(geo, 27),
    new T.LineBasicMaterial({ color: 0xffe6a3, transparent: true, opacity: 0.8 }),
  )
  tilt.add(edges)
  // Inlaid brass star and pinstripe follow the face, including during side turns.
  const cx = p.face.reduce((a, b) => a + b[0], 0) / p.face.length,
    cy = p.face.reduce((a, b) => a + b[1], 0) / p.face.length
  const z = p.depth / 2 + 0.043 / scale
  const stripe = new T.BufferGeometry().setFromPoints(
    p.face.map(([x, y]) => new T.Vector3(x * 0.8 + cx * 0.2, y * 0.8 + cy * 0.2, z)),
  )
  tilt.add(new T.LineLoop(stripe, new T.LineBasicMaterial({ color: 0xffefb4 })))
  const sparkle = Array.from({ length: 8 }, (_, i) =>
    new T.Vector2(Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)).multiplyScalar(
      (i % 2 ? 0.055 : 0.163) / scale,
    ),
  )
  part(
    tilt,
    new T.ShapeGeometry(new T.Shape(sparkle)),
    new T.MeshBasicMaterial({ color: 0xfff2ab }),
    cx,
    cy,
    z,
  )
  return { root, roll, tilt }
}
export class LevelBuilder {
  constructor(scene, camera, renderer) {
    this.scene = scene
    this.camera = camera
    this.renderer = renderer
    this.stage = document.getElementById('stage')
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.map = glowMap()
    // Only redraw the static room on resize. Its lamps and the interactive
    // turntables stay live in the foreground scene.
    this.room = new T.Scene()
    this.lamps = workshop(this.room, this.map)
    this.room.children.filter((o) => o.isLight).forEach((o) => scene.add(o.clone()))
    this.lamps.forEach((lamp) => scene.add(lamp))
    this.cache = new T.WebGLRenderTarget(1, 1, { samples: 2 })
    this.cache.texture.colorSpace = T.SRGBColorSpace
    this.scene.background = this.cache.texture
    this.paper = new Paper()
    part(
      scene,
      new T.PlaneGeometry(VIEW.paper, VIEW.paper * 0.6),
      new T.MeshBasicMaterial({ map: this.paper.map }),
      0,
      1.63,
      0.19,
    )
    const rand = randomSource()
    const points = []
    for (let i = 0; i < 78; i++) {
      const x = rand() * 24 - 12,
        y = rand() * 11 - 5.5
      if (Math.abs(x) > 4.4 || y < -0.95) points.push(x, y, 3)
    }
    const dust = new T.BufferGeometry()
    dust.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    this.motes = new T.Points(
      dust,
      new T.PointsMaterial({
        color: 0xffbe66,
        size: 4,
        map: this.map,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    scene.add(this.motes)
    this.group = new T.Group()
    scene.add(this.group)
    eventBus.on(Events.RENDER, () => this.update())
    new ResizeObserver(() => {
      if (this.width !== this.stage.clientWidth || this.height !== this.stage.clientHeight) this.resize()
    }).observe(this.stage)
    this.renderer.domElement.addEventListener('webglcontextrestored', () => this.resize())
    this.resize()
  }
  resize() {
    const w = Math.max(this.stage.clientWidth, 1),
      h = Math.max(this.stage.clientHeight, 1)
    this.unit = Math.min(w / VIEW.width, h / VIEW.height)
    this.width = w
    this.height = h
    const x = w / (this.unit * 2),
      y = h / (this.unit * 2)
    Object.assign(this.camera, { left: -x, right: x, top: y, bottom: -y })
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
    const { width, height } = this.renderer.domElement
    this.cache.setSize(width, height)
    this.renderer.setRenderTarget(this.cache)
    this.renderer.render(this.room, this.camera)
    this.renderer.setRenderTarget(null)
    this.positionUI()
    this.resized = true
  }
  positionUI() {
    const pos = (node, x, y) => {
      node.style.left = this.width / 2 + x * this.unit + 'px'
      // Keep centered 44 px touch targets inside the stage on short screens.
      const desiredY = this.height / 2 - y * this.unit
      node.style.top = Math.min(desiredY, this.height - node.offsetHeight / 2 - 2) + 'px'
    }
    pos(document.getElementById('match'), 0, -0.8)
    this.items?.forEach(({ x }, i) => pos(document.getElementById('p' + i), x, -3.78))
  }
  locate(x, y) {
    const b = this.stage.getBoundingClientRect()
    const X = (x - b.left - this.width / 2) / this.unit,
      Y = (y - b.top - this.height / 2) / this.unit
    return this.items.findIndex((p) => Math.abs(X - p.x) < VIEW.spacing / 2 && Y >= 0.89 && Y < 4.2)
  }
  build() {
    this.group.traverse((m) => {
      if (!m.geometry) return
      m.geometry.dispose()
      for (const mat of [m.material].flat()) mat.dispose()
    })
    this.group.clear()
    this.pieces = s.pieces
    this.items = s.pieces.map((p, i) => {
      const x = (i - (s.pieces.length - 1) / 2) * VIEW.spacing
      const base = new T.Group()
      base.position.set(x, -3.49, 0.1)
      base.rotation.x = 0.32
      this.group.add(base)
      ring(base, 0, 0, 0, 1.13, 0.23, 0x40192a, 1.19)
      ring(base, 0, 0.13, 0, 1.14, 0.075, 0xffac4d)
      ring(base, 0, 0.21, 0, 1.05, 0.13, 0x702d34)
      ring(base, 0, 0.29, 0, 0.98, 0.05, 0x2d233b)
      ring(base, 0, 0.4, 0, 0.19, 0.23, 0xd58432, 0.38)
      ring(base, 0, 0.68, 0, 0.054, 0.61, 0xf4cb73)
      const border = ring(base, 0, 0.33, 0, 1, 0.05, new T.MeshBasicMaterial({ color: COLORS[i] }))
      const inside = ring(base, 0, 0.357, 0, 0.905, 0.04, 0x351b34)
      const halo = part(
        this.group,
        new T.PlaneGeometry(3.2, 3.2),
        new T.MeshBasicMaterial({
          map: this.map,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          color: COLORS[i],
        }),
        x,
        -2.36,
        -0.65,
      )
      const gem = sculpture(p, i)
      this.group.add(gem.root)
      gem.root.position.set(x, -2.08, 0.87)
      const pose = s.poses[i]
      return { ...gem, x, border, inside, halo, pose, angles: [(pose & 3) * HALF_PI, (pose >> 2) * HALF_PI] }
    })
    this.positionUI()
  }
  update() {
    const key = [s.level, s.selected, ...s.poses].join(',')
    if (this.snapshot === key) return
    this.snapshot = key
    if (this.pieces !== s.pieces) this.build()
    this.items.forEach((v, i) => {
      const pose = s.poses[i],
        active = i === s.selected
      if (v.pose !== pose) {
        const end = [(pose & 3) * HALF_PI, (pose >> 2) * HALF_PI]
        end[0] += Math.round((v.angles[0] - end[0]) / (Math.PI * 2)) * Math.PI * 2
        v.tween = { elapsed: 0, start: v.angles, end }
        v.pose = pose
      }
      v.halo.material.opacity = active ? 0.65 : 0.14
      v.border.material.color.set(active ? '#fff39c' : COLORS[i])
      v.border.scale.setScalar(active ? 1.1 : 1)
    })
    this.dirty = true
  }
  animate(ms, clock) {
    const t = this.reduced ? 0 : clock * 0.001
    this.lamps.forEach(
      (obj, i) => (obj.material.opacity = 0.85 + Math.sin(3 * t + i) * 0.086 + Math.sin(7 * t + i) * 0.038),
    )
    this.motes.position.y = Math.sin(t * 0.6) * 0.23
    this.motes.position.x = Math.cos(t * 0.4) * 0.26
    this.items.forEach((v, i) => {
      if (v.tween) {
        const k = v.tween
        k.elapsed += ms
        const u = this.reduced ? 1 : Math.min(1, k.elapsed / GAME.snap)
        const f = 1 - (1 - u) ** 3
        v.angles = k.start.map((a, j) => a + (k.end[j] - a) * f)
        if (u === 1) v.tween = null
        this.dirty = true
      }
      v.roll.rotation.z = v.angles[0]
      v.tilt.rotation.y = v.angles[1]
      v.root.position.y = -2.11 + (this.reduced ? 0 : Math.sin(2 * t + i) * 0.035)
      v.root.scale.setScalar(i === s.selected ? 1 : 0.86)
    })
    if (this.dirty) {
      this.repaint = true
      this.paper.paint(
        s.pieces,
        this.items.map((v) => v.angles),
        s.selected,
        s.match === 100 && !this.items.some((v) => v.tween),
      )
      this.dirty = false
    }
  }
}
