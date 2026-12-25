import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'

test('Chromium game flow', { timeout: 280000 }, async (t) => {
  const server = await createServer({ server: { host: '127.0.0.1', port: 4162 } })
  await server.listen()
  t.after(() => server.close())
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_BIN || ['/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync),
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  t.after(() => browser.close())
  const url = process.env.GAME_URL || server.resolvedUrls.local[0]
  for (const [width, height, lang] of [
    [1280, 800, 'en'],
    [360, 640, 'ru'],
  ]) {
    const fallback = await browser.newPage({ viewport: { width, height } })
    await fallback.addInitScript((lang) => {
      localStorage.setItem('pg:lantern-lens:locale', lang)
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind.startsWith('webgl') ? null : get.call(this, kind, ...args)
      }
    }, lang)
    await fallback.goto(url)
    assert.equal(await fallback.locator('button:visible, canvas:visible').count(), 0)
    assert.equal(await fallback.locator('html').getAttribute('lang'), lang)
    const alert = fallback.getByRole('alert')
    assert.match(await alert.innerText(), /WebGL 2/)
    const b = await alert.boundingBox()
    assert.ok(b && b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= height)
    if (process.env.QA_DIR)
      await fallback.screenshot({ path: process.env.QA_DIR + '/fallback-' + lang + '.png' })
    await fallback.close()
  }
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      locale: 'ru-RU',
      reducedMotion: 'reduce',
      viewport: mobile ? { width: 360, height: 640 } : { width: 1280, height: 800 },
      hasTouch: mobile,
      isMobile: mobile,
    })
    const errors = []
    const capture = async (name) => {
      if (!process.env.QA_DIR) return
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({
        path: process.env.QA_DIR + '/' + (mobile ? 'mobile' : 'desktop') + '-' + name + '.png',
      })
    }
    page.on('pageerror', (e) => {
      console.error(e)
      errors.push(String(e))
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        console.error(m.text())
        errors.push(m.text())
      }
    })
    await page.route('**/*', (route) => {
      if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue()
      errors.push('External URL ' + route.request().url())
      return route.abort()
    })
    await page.goto(url)
    console.log('playing at', page.viewportSize())
    const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()))
    const act = async (id) => {
      const node = page.locator('#' + id)
      await node.waitFor({ state: 'visible', timeout: 7000 })
      const b = await node.boundingBox()
      assert.ok(
        b.x >= 0 &&
          b.y >= 0 &&
          b.x + b.width <= page.viewportSize().width + 1 &&
          b.y + b.height <= page.viewportSize().height + 1,
        'off-screen control ' + id,
      )
      const x = b.x + b.width / 2,
        y = b.y + b.height / 2
      if (mobile) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
    }
    await page.waitForFunction(() => !!window.render_game_to_text, {}, { timeout: 24000 })
    assert.equal((await state()).mode, 'ready')
    await capture('ready')
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en')
    assert.ok(await page.evaluate(() => document.querySelector('canvas').getContext('webgl2')))
    if (mobile) await act('globe')
    else {
      await page.locator('#globe').focus()
      await page.keyboard.press('Enter')
    }
    await capture('language')
    await act('ru')
    await page.reload()
    await capture('ru')
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'ru')
    await act('p1')
    assert.equal((await state()).selected, 1)
    await act('p0')
    await act('sound')
    assert.equal((await state()).sound, false)
    if (mobile) await act('right')
    else await page.keyboard.press('ArrowRight')
    assert.equal((await state()).mode, 'playing')
    await act('undo')
    const selector = await page.locator('#p1').boundingBox()
    const x = selector.x + 22,
      y = selector.y + 22 - (mobile ? 56 : 90)
    if (mobile) await page.touchscreen.tap(x, y)
    else {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 55, y)
      await page.mouse.up()
      assert.equal((await state()).poses[1], 3)
      await act('undo')
    }
    assert.equal((await state()).selected, 1)
    const before = await state()
    await act('pause')
    await capture('pause')
    await act('globe')
    await act('en')
    await act('resume')
    assert.deepEqual((await state()).poses, before.poses)
    await page.evaluate(() => window.advanceTime(120001))
    assert.equal((await state()).mode, 'lost')
    await act('again')
    for (let level = 0; level < 6; level++) {
      console.log('level', level + 1)
      for (let move = 0; move <= level; move++) {
        await act('hint')
        await act((await state()).hint.action)
      }
      assert.equal((await state()).solved, level + 1)
      if (level < 5)
        await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).mode === 'playing')
    }
    const final = await state()
    console.log({ score: final.score, draws: final.draws })
    assert.equal(final.mode, 'won')
    await capture('won')
    assert.ok(final.score >= 600)
    await act('again')
    assert.equal((await state()).score, 0)
    await page.reload()
    assert.equal((await state()).best, final.score)
    assert.equal((await state()).sound, false)
    if (mobile) {
      await page.setViewportSize({ width: 800, height: 360 })
      await act('globe')
      await act('ru')
      await act('pause')
      await capture('landscape')
      await act('resume')
      await act('right')
      assert.equal((await state()).mode, 'playing')
    }
    if (mobile) {
      await page.setViewportSize({ width: 640, height: 300 })
      await page.waitForFunction(
        () => document.querySelector('canvas').width === document.querySelector('#stage').clientWidth,
      )
      await act('undo')
      await act('left')
      await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).level === 1)
      for (const index of [2, 1, 0]) {
        const box = await page.locator('#p' + index).boundingBox()
        assert.ok(box.width >= 44 && box.height >= 44)
        console.log('640x300 selector', index + 1, box)
        await act('p' + index)
        assert.equal((await state()).selected, index)
      }
      await capture('compact')
      await act('right')
      await act('p2')
      await act('left')
      assert.equal((await state()).solved, 2)
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
})
