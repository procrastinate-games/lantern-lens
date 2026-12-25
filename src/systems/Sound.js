import { eventBus, Events } from '../core/EventBus.js'
import { gameState as s } from '../core/GameState.js'
export class Sound {
  constructor() {
    eventBus.on(Events.SFX, (kind) => {
      if (!s.sound) {
        this.ctx?.suspend()
        return
      }
      if (!window.AudioContext) return
      try {
        const ctx = (this.ctx ??= new AudioContext())
        ctx.resume().catch(() => {})
        const bell = kind === 'clear',
          t = ctx.currentTime
        for (const [hz, lifetime] of bell
          ? [
              [850, 0.65],
              [1770, 0.34],
              [2380, 0.17],
            ]
          : [
              [kind === 'flip' ? 290 : 410, 0.065],
              [760, 0.028],
            ]) {
          const osc = ctx.createOscillator(),
            gain = ctx.createGain()
          osc.frequency.value = hz
          if (!bell) osc.frequency.exponentialRampToValueAtTime(hz * 0.65, t + lifetime)
          gain.gain.setValueAtTime(0.0001, t)
          gain.gain.exponentialRampToValueAtTime(0.046, t + 0.004)
          gain.gain.exponentialRampToValueAtTime(0.0001, t + lifetime)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start()
          osc.stop(t + lifetime)
        }
      } catch {
        /* No audio device */
      }
    })
  }
}
