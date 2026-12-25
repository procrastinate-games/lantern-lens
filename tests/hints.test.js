import { test } from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/core/Constants.js'
import { measure, move, hint } from '../src/gameplay/Projection.js'

test('hints always shorten the route, even after arbitrary play', () => {
  // Reverse BFS from all solutions gives an independent distance oracle.
  let checked = 0
  for (const pieces of levels) {
    const poses = Array.from({ length: 8 ** pieces.length }, (_, k) =>
      pieces.map((_, j) => (k >> (3 * j)) & 7),
    )
    const queue = poses.filter((p) => measure(pieces, p) === 100)
    const costs = new Map(queue.map((p) => [p.join(), 0]))
    for (const p of queue) {
      for (const action of ['left', 'right', 'flip']) {
        for (let j = 0; j < p.length; j++) {
          const next = [...p]
          next[j] = move(next[j], action)
          if (costs.has(next.join())) continue
          costs.set(next.join(), costs.get(p.join()) + 1)
          queue.push(next)
        }
      }
    }
    assert.equal(costs.size, poses.length)
    for (const p of poses) {
      const cost = costs.get(p.join())
      if (cost === 0) continue
      const { index, action } = hint(pieces, p)
      const next = [...p]
      next[index] = move(p[index], action)
      assert.equal(costs.get(next.join()), cost - 1)
      checked++
    }
  }
  assert.equal(checked, 2614)
})
