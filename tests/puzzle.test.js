import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/core/Constants.js'
import { project, measure, distance, hint, move } from '../src/gameplay/Projection.js'
import { gameState as s } from '../src/core/GameState.js'
import { strings } from '../src/ui/strings.js'

test('complete translations', () => {
  assert.deepEqual(Object.keys(strings.en).sort(), Object.keys(strings.ru).sort())
  for (const key in strings.en) {
    assert.ok(strings.ru[key])
    assert.deepEqual(
      String(strings.en[key])
        .match(/\{\w+\}/g)
        ?.sort(),
      String(strings.ru[key])
        .match(/\{\w+\}/g)
        ?.sort(),
    )
  }
  assert.equal(levels.length, 6)
})
for (const [i, pieces] of levels.entries())
  test('all reachable projections, picture ' + (i + 1), () => {
    const start = pieces.map((p) => p.start),
      goal = pieces.map((p) => p.end)
    const polygons = pieces.map((p) => Array.from({ length: 8 }, (_, n) => project(p, n)))
    for (const poly of polygons.flat())
      for (const [x, y] of poly) assert.ok(Math.abs(x) < 6 && Math.abs(y) < 3.6, 'off paper ' + x + ',' + y)
    let min = Infinity,
      states = 0,
      wins = 0
    for (let k = 0; k < 8 ** pieces.length; k++) {
      let pose = pieces.map((_, j) => (k >> (3 * j)) & 7)
      let m = measure(pieces, pose)
      assert.ok(m >= 0 && m <= 100)
      states++
      if (m === 100) {
        wins++
        min = Math.min(min, distance(start, pose))
      }
    }
    assert.equal(measure(pieces, goal), 100)
    assert.ok(measure(pieces, start) < 100)
    let poses = [...start],
      steps = 0
    while (measure(pieces, poses) < 100 && steps < 12) {
      const { index, action } = hint(pieces, poses)
      poses[index] = move(poses[index], action)
      steps++
    }
    console.log({ states, wins, min, steps })
    assert.equal(min, i + 1)
    assert.equal(steps, min)
  })
test('undo, pause, clock and scoring', () => {
  s.reset()
  s.tick(5000)
  assert.equal(s.remaining, 120000)
  s.act('right')
  s.act('undo')
  assert.equal(s.score, 0)
  assert.deepEqual(
    s.poses,
    levels[0].map((p) => p.start),
  )
  s.tick(2000)
  s.act('pause')
  s.tick(5000)
  assert.equal(s.remaining, 118000)
  s.act('pause')
  s.tick(118000)
  assert.equal(s.mode, 'lost')
  s.act('restart')
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j <= i; j++) {
      let h = hint(s.pieces, s.poses)
      s.act('select', h.index)
      s.act(h.action)
    }
    assert.equal(s.solved, i + 1)
    if (i < 5) {
      assert.equal(s.mode, 'clear')
      s.tick(1500)
    }
  }
  assert.equal(s.score, 720)
  assert.equal(s.mode, 'won')
  s.act('restart')
  assert.equal(s.best, 720)
})

test('invalid saved locale and denied storage keep the current run playable', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => 'xx' } })
    const { gameState: invalid } = await import('../src/core/GameState.js?invalid')
    assert.equal(invalid.lang, 'en')
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('Storage disabled')
      },
    })
    const { gameState: blocked } = await import('../src/core/GameState.js?blocked')
    blocked.act('left')
    blocked.act('globe')
    blocked.act('locale', 'ru')
    assert.equal(blocked.lang, 'ru')
    assert.equal(blocked.solved, 1)
    blocked.act('restart')
    assert.equal(blocked.best, 100)
    assert.equal(blocked.lang, 'ru')
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})
test('blocked input cannot change the run; time bonus uses full seconds', () => {
  s.reset()
  s.act('right')
  s.tick(3001)
  s.act('globe')
  s.act('flip')
  s.tick(100000)
  assert.equal(s.remaining, 116999)
  assert.equal(s.poses[0], 2)
  s.act('locale', 'en')
  for (let i = 0; i < 6; i++) {
    let moves = 0
    while (moves++ < 8 && s.mode === 'playing') {
      s.act('hint')
      s.act(s.hint.action)
    }
    s.tick(1000)
  }
  assert.equal(s.mode, 'won')
  assert.equal(s.score, 716)
})
