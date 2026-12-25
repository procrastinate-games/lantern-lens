import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
test('both references use Game Publisher v8 and the release is published', () => {
  const workflow = read('.github/workflows/publish.yml')
  assert.match(workflow, /uses: procrastinate-games\/game-publisher\/\.github\/workflows\/publish\.yml@v8\s/)
  assert.match(workflow, /with:\s+platform-ref: v8\s/)
  assert.equal(JSON.parse(read('public/game.json')).status, 'published')
})
test('template attribution, both terms, Three.js and font notices are complete', () => {
  const notices = read('public/NOTICES.txt')
  for (const term of [
    'OpusGameLabs',
    '53676bd2a524989745ce7cbd4128c17e8a20dd3d',
    'EventBus.js',
    'MIT License',
    'ISC License',
    'Permission is hereby granted, free of charge',
    'Permission to use, copy, modify, and/or distribute',
    'IN NO EVENT SHALL THE AUTHOR',
  ]) {
    assert.ok(notices.includes(term), term)
  }
  for (const pkg of ['three', '@fontsource/nunito', '@fontsource/alegreya']) {
    assert.ok(notices.includes(read('node_modules/' + pkg + '/LICENSE').trim()), pkg)
  }
  if (process.env.GAME_URL) {
    assert.equal(read('dist/NOTICES.txt'), notices)
    assert.ok(read('dist/index.html').includes(notices))
  }
})
