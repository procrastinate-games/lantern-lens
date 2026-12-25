import { Game } from './core/Game.js'
import { gameState as s } from './core/GameState.js'
import { strings } from './ui/strings.js'
try {
  const game = new Game()
  window.render_game_to_text = () =>
    JSON.stringify({
      coords: 'Paper center is (0,0), x right, y up. Quarter turns counterclockwise, bit 2 for side.',
      ...s,
      history: s.history.length,
      draws: game.renderer.info.render.calls,
    })
  window.advanceTime = (ms) => {
    game.sync(ms)
    game.draw()
  }
} catch (error) {
  const text = strings[s.lang]
  document.documentElement.lang = s.lang
  document.title = text.title
  const fallback = document.createElement('main')
  fallback.id = 'fallback'
  const heading = document.createElement('h1')
  heading.textContent = text.title
  const message = document.createElement('p')
  message.setAttribute('role', 'alert')
  message.textContent = text.fail
  fallback.append(heading, message)
  document.getElementById('veil').remove()
  document.querySelector('main').replaceWith(fallback)
  console.error(error)
}
