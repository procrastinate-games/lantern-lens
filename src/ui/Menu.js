import { gameState as s } from '../core/GameState.js'
import { eventBus, Events } from '../core/EventBus.js'
import { levels } from '../core/Constants.js'
import { strings } from './strings.js'
import './style.css'

const paths = {
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20Z',
  pause: 'M7 5v14h2V5z M15 5v14h2V5z',
  clock: 'M12 4a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 9v4l3 2M10 1h4',
  star: 'm12 2 3.2 6.4 7 1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7-1Z',
  left: 'M4 10a8.6 8.6 0 1 1 2 8M4 4v6h6',
  right: 'M20 10a8.6 8.6 0 1 0-2 8M20 4v6h-6',
  flip: 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10',
  undo: 'M3 10l6-6M3 10l6 6M4 10h10q7 0 7 7v2',
  hint: 'M9 17c0-3-4-3-4-8a7 7 0 0 1 14 0c0 5-4 5-4 8ZM10 21h4',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 9q3 3 0 6M19 6q6 6 0 12',
  off: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6M16 15l6-6',
}
const $ = (id) => document.getElementById(id)
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>'
export class Menu {
  constructor() {
    document
      .querySelectorAll('[data-icon]')
      .forEach((n) => n.insertAdjacentHTML('afterbegin', icon(n.dataset.icon)))
    $('version').textContent = 'v' + __VERSION__
    eventBus.on(Events.RENDER, () => this.render())
  }
  time() {
    const seconds = Math.ceil(s.remaining / 1000)
    if (this.last === seconds) return
    this.last = seconds
    $('time').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
    $('time').classList.toggle('urgent', seconds <= 15)
  }
  render() {
    const t = strings[s.lang]
    document.documentElement.lang = s.lang
    document.title = t.title
    document.querySelectorAll('[data-i]').forEach((n) => (n.textContent = t[n.dataset.i]))
    $('lang').textContent = s.lang.toUpperCase()
    $('name').textContent = t.names[s.level]
    $('progress').innerHTML = levels
      .map((_, i) => '<i class="' + (i < s.solved ? 'done' : i === s.level ? 'now' : '') + '"></i>')
      .join('')
    $('progress').setAttribute('aria-label', s.level + 1 + ' / ' + levels.length)
    $('score').textContent = s.score
    this.time()
    $('sound').innerHTML = icon(s.sound ? 'sound' : 'off')
    $('sound').setAttribute('aria-pressed', String(s.sound))
    $('sound').setAttribute('aria-label', t.sound)
    $('pause').setAttribute('aria-label', t.pause)
    $('version').hidden = s.mode !== 'ready'
    const win = s.mode === 'won',
      end = win || s.mode === 'lost',
      clear = s.mode === 'clear'
    $('match').textContent = clear ? t.clear : t.match + '  ' + s.match + '%'
    $('match').classList.toggle('good', clear || win)
    $('undo').disabled = !s.history.length || clear
    for (const a of ['left', 'flip', 'right', 'hint']) {
      $(a).disabled = clear
      $(a).classList.toggle(
        'suggest',
        a === (s.hint?.action || (s.mode === 'ready' && s.selected === 0 ? 'left' : '')),
      )
    }
    for (let i = 0; i < 3; i++) {
      const n = $('p' + i)
      n.hidden = !s.pieces[i]
      n.setAttribute('aria-pressed', String(i === s.selected))
      n.classList.toggle('lit', i === s.selected)
      n.setAttribute('aria-label', t.select.replace('{n}', i + 1))
    }
    $('message').textContent = s.hint
      ? t.point.replace('{n}', s.selected + 1).replace('{action}', t[s.hint.action])
      : s.mode === 'ready' && s.selected === 0
        ? t.first
        : s.level === 1
          ? t.second
          : s.level === 2
            ? t.third
            : t.tip
    $('note').textContent = s.hint
      ? t.hinted
      : s.mode === 'ready'
        ? t.ready
        : t.best + '  ' + s.best + '   ·   ' + t.solved + '  ' + s.solved + ' / 6'
    const globe = s.modal === 'globe',
      pause = s.modal === 'pause'
    $('veil').hidden = !s.modal && !end
    $('heading').textContent = globe ? 'Language / Язык' : pause ? t.paused : win ? t.won : t.lost
    $('help').hidden = !pause
    $('resume').textContent = s.mode === 'ready' ? t.back : t.resume
    $('restart').hidden = s.mode === 'ready'
    $('result').hidden = !end || !!s.modal
    $('languages').hidden = !globe
    for (const id of ['en', 'ru']) $(id).setAttribute('aria-pressed', String(s.lang === id))
    $('total').textContent = t.score + '  ' + s.score
    $('record').textContent = t.best + '  ' + s.best
    $('count').textContent = t.solved + '  ' + s.solved + ' / 6   ×   100'
    $('bonus').textContent = t.bonus + '  +' + s.bonus
    $('bonus').hidden = !win
    $('pause').disabled = end || !!s.modal
    for (const id of ['stage', 'pad']) $(id).inert = !$('veil').hidden
    const target = globe ? s.lang : pause ? 'resume' : end ? 'again' : null
    if (target !== this.focus) {
      if (target) $(target).focus({ preventScroll: true })
      else if (this.focus) $('globe').blur()
      this.focus = target
    }
  }
}
