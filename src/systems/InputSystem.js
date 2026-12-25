import { eventBus, Events } from '../core/EventBus.js'
import { gameState as s } from '../core/GameState.js'
const send = (action, value) => eventBus.emit(Events.INPUT, { action, value })
export class InputSystem {
  constructor(canvas, locate) {
    document.querySelectorAll('button').forEach(
      (button) =>
        (button.onclick = () => {
          const id = button.id
          if (/^p\d$/.test(id)) send('select', Number(id[1]))
          else if (id === 'en' || id === 'ru') send('locale', id)
          else send({ again: 'restart', resume: 'pause' }[id] || id)
        }),
    )
    document.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (e.key === 'Escape') {
        if (s.modal === 'globe') send('globe')
        else if (!['won', 'lost'].includes(s.mode)) send('pause')
        return
      }
      if (s.modal) return
      if (['lost', 'won'].includes(s.mode) && e.key === 'Enter' && document.activeElement === document.body) {
        send('restart')
        return
      }
      const cmd = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'flip',
        ArrowDown: 'flip',
        KeyZ: 'undo',
        KeyH: 'hint',
        KeyM: 'sound',
      }[e.code]
      if (cmd) {
        e.preventDefault()
        send(cmd)
      }
      if (['1', '2', '3'].includes(e.key)) send('select', Number(e.key) - 1)
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && ['playing', 'clear'].includes(s.mode) && !s.modal) send('pause')
    })
    let down
    canvas.onpointerdown = (e) => {
      const pick = locate(e.clientX, e.clientY)
      if (pick === -1 || !e.isPrimary) return
      canvas.setPointerCapture(e.pointerId)
      down = { x: e.clientX, y: e.clientY, id: e.pointerId }
      send('select', pick)
    }
    canvas.onpointercancel = () => {
      down = null
    }
    canvas.onpointerup = (e) => {
      if (!down || e.pointerId !== down.id) return
      const dx = e.clientX - down.x,
        dy = e.clientY - down.y
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 24)
        send(Math.abs(dy) > Math.abs(dx) ? 'flip' : dx > 0 ? 'right' : 'left')
      down = null
    }
  }
}
