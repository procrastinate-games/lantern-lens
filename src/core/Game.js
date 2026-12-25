import * as T from 'three'
import { eventBus, Events } from './EventBus.js'
import { gameState as s } from './GameState.js'
import { GAME, VIEW } from './Constants.js'
import { Menu } from '../ui/Menu.js'
import { InputSystem } from '../systems/InputSystem.js'
import { LevelBuilder } from '../level/LevelBuilder.js'
import { Sound } from '../systems/Sound.js'

export class Game {
  constructor() {
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, GAME.dpr))
    document.getElementById('stage').prepend(this.renderer.domElement)
    this.camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 50)
    this.camera.position.z = 20
    this.scene = new T.Scene()
    this.menu = new Menu()
    this.sound = new Sound()
    this.level = new LevelBuilder(this.scene, this.camera, this.renderer)
    this.input = new InputSystem(this.renderer.domElement, (x, y) => this.level.locate(x, y))
    this.last = performance.now()
    this.clock = 0
    this.idlePeriod = 88
    this.slowFrames = 0
    eventBus.on(Events.INPUT, ({ action, value }) => {
      this.sync()
      const before = s.solved
      s.act(action, value)
      eventBus.emit(Events.SFX, s.solved > before ? 'clear' : action)
      eventBus.emit(Events.RENDER)
      if (this.level.dirty || this.level.repaint) this.draw()
    })
    eventBus.emit(Events.RENDER)
    this.draw()
    this.renderer.setAnimationLoop(() => {
      if (performance.now() - this.last < 1000 / VIEW.maxFPS) return
      this.sync()
      if (
        this.level.repaint ||
        this.level.resized ||
        (!this.level.reduced &&
          !s.modal &&
          !['won', 'lost'].includes(s.mode) &&
          this.clock - this.painted > this.idlePeriod)
      )
        this.draw()
    })
  }
  sync(extra = 0) {
    const now = performance.now(),
      ms = Math.max(0, now - this.last) + extra
    this.last = now
    if (ms > 110 && !extra && !s.modal) {
      if (++this.slowFrames > 3) this.idlePeriod = 1100
    }
    const old = s.mode
    s.tick(ms)
    if (s.mode !== old) eventBus.emit(Events.RENDER)
    if (!s.modal) {
      this.clock += ms
      this.menu.time()
      this.level.animate(ms, this.clock)
    }
  }
  draw() {
    if (this.level.dirty) this.level.animate(0, this.clock)
    this.renderer.render(this.scene, this.camera)
    this.level.repaint = this.level.resized = false
    this.painted = this.clock
  }
}
