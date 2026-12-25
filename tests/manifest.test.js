import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('catalog, version and cover agree', () => {
  const game = JSON.parse(readFileSync('public/game.json'))
  const pkg = JSON.parse(readFileSync('package.json'))
  const lock = JSON.parse(readFileSync('package-lock.json'))
  assert.equal(game.slug, 'lantern-lens')
  assert.equal(game.slug, pkg.name)
  assert.equal(game.dimension, '3D')
  assert.equal(game.useCustomDomain, true)
  assert.equal(game.languages, 'English, Russian')
  assert.deepEqual(game.supportedDevices, ['desktop', 'mobile'])
  assert.ok(game.categories.includes(game.primaryCategory))
  assert.equal(pkg.version, lock.packages[''].version)
  assert.ok(readFileSync('CHANGELOG.md', 'utf8').includes('## ' + pkg.version))
  assert.equal(readFileSync('public/cover.webp').subarray(8, 12).toString(), 'WEBP')
})
