import { GAME, levels } from './Constants.js'
import { hint, move, measure } from '../gameplay/Projection.js'
function load(k) {
  try {
    return localStorage.getItem(GAME.store + k)
  } catch {
    return null
  }
}
function save(k, v) {
  try {
    localStorage.setItem(GAME.store + k, v)
  } catch {
    /* session only */
  }
}
class GameState {
  constructor() {
    this.best = Number(load('best')) || 0
    this.lang = load('locale') === 'ru' ? 'ru' : 'en'
    this.sound = load('sound') !== 'off'
    this.reset()
  }
  reset() {
    this.remaining = GAME.time
    this.score = this.solved = this.bonus = 0
    this.mode = 'ready'
    this.modal = ''
    this.load()
  }
  load() {
    this.level = this.solved
    this.pieces = levels[this.level]
    this.poses = this.pieces.map((p) => p.start)
    this.history = []
    this.selected = 0
    this.hint = null
    this.match = measure(this.pieces, this.poses)
  }
  tick(ms) {
    if (this.modal) return
    if (this.mode === 'clear') {
      this.delay -= ms
      if (this.delay <= 0) {
        this.load()
        this.mode = 'playing'
      }
    } else if (this.mode === 'playing') {
      this.remaining = Math.max(0, this.remaining - ms)
      if (!this.remaining) this.mode = 'lost'
    }
  }
  act(action, value) {
    if (action === 'restart') {
      this.reset()
      return
    }
    if (action === 'locale') {
      this.lang = value
      save('locale', value)
      this.modal = this.previous || ''
      return
    }
    if (action === 'globe') {
      if (this.modal === 'globe') this.modal = this.previous
      else {
        this.previous = this.modal
        this.modal = 'globe'
      }
      return
    }
    if (action === 'sound') {
      this.sound = !this.sound
      save('sound', this.sound ? 'on' : 'off')
      return
    }
    if (action === 'pause') {
      this.modal = this.modal ? '' : 'pause'
      return
    }
    if (this.modal || !['ready', 'playing'].includes(this.mode)) return
    if (action === 'hint') {
      this.hint = hint(this.pieces, this.poses)
      this.selected = this.hint.index
      return
    }
    this.hint = null
    if (action === 'select') {
      if (this.pieces[value]) this.selected = value
      return
    }
    if (action === 'undo' && this.history.length) {
      const prev = this.history.pop()
      this.poses = prev.poses
      this.selected = prev.selected
    } else if (['left', 'right', 'flip'].includes(action)) {
      this.mode = 'playing'
      this.history.push({ poses: [...this.poses], selected: this.selected })
      this.poses[this.selected] = move(this.poses[this.selected], action)
    } else return
    this.match = measure(this.pieces, this.poses)
    if (this.match === 100) {
      this.solved++
      this.mode = this.solved === levels.length ? 'won' : 'clear'
      this.delay = GAME.clear
      this.bonus = this.mode === 'won' ? Math.floor(this.remaining / 1000) : 0
      this.score = this.solved * GAME.reward + this.bonus
      if (this.best < this.score) {
        this.best = this.score
        save('best', this.best)
      }
    }
  }
}
export const gameState = new GameState()
