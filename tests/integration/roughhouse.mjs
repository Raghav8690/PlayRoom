// Local lab only. The Workers CI suite builds the public catalogue without this service.
import assert from 'node:assert/strict'
import test from 'node:test'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright-core'

const brave = '/snap/brave/current/opt/brave.com/brave/brave'
const origin = 'http://127.0.0.1:5190/'

test('the course supports mouse lock, drag, touch help and a shared toy and separate sparring seats', {timeout: 150000}, async t => {
  const lab = fork('scripts/roughhouse.mjs')
  const exited = once(lab, 'exit')
  let browser
  t.after(async () => {
    try {
      await browser?.close()
    } finally {
      lab.kill()
      await exited
    }
  })
  const [message] = await Promise.race([once(lab, 'message'), exited])
  assert.equal(message, 'ready')
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || (existsSync(brave) ? brave : undefined),
    args: ['--enable-unsafe-swiftshader','--use-angle=swiftshader']
  })
  const errors = []
  // Keep the CSS viewports while reducing raster work on software WebGL.
  const pc = await browser.newPage({deviceScaleFactor: 0.5, viewport: {width: 960, height: 540}})
  const phone = await browser.newPage({deviceScaleFactor: 0.5, viewport: {width: 740, height: 360}, hasTouch: true})
  const ready = (page, timeout) => page.locator('button.drop:enabled').waitFor({timeout})
  const number = (page, n) => page.getByText('#' + n, {exact: true}).waitFor({state: 'attached'})

  for (const page of [pc, phone]) {
    page.setDefaultTimeout(15000)
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url().split('?')[0])
    })
    await page.goto(origin)
    await ready(page, 35000)  // Allow for two software WebGL contexts at startup.
    assert.equal(await page.locator('canvas').count(), 1)
    assert.equal(await page.locator('.meter strong').textContent(), '0.70 m')
  }
  await pc.getByText('2/2').waitFor()
  await pc.bringToFront()
  await pc.keyboard.press('e')
  await Promise.all([pc,phone].map(page => page.getByRole('button',{name:/Throw/}).waitFor()))
  await pc.keyboard.press('e')
  await pc.locator('.throw').waitFor({state:'hidden'})
  await pc.locator('.pick:enabled').waitFor()
  await pc.keyboard.press('e')
  await pc.locator('.throw').waitFor()
  await pc.keyboard.press('f')
  await Promise.all([pc,phone].map(page => page.locator('.throw').waitFor({state:'hidden'})))
  const canvas = pc.locator('canvas')
  const front = await canvas.screenshot()
  await pc.mouse.move(460, 290)
  await pc.mouse.down()
  await pc.mouse.move(650, 290)
  await pc.mouse.up()
  const dragged = await canvas.screenshot()
  assert.ok(!front.equals(dragged), 'dragging should change the camera view')
  await pc.keyboard.press('l')
  await pc.waitForFunction(() => document.pointerLockElement === document.querySelector('canvas'))
  await pc.getByRole('button', {name: /Unlock mouse/}).waitFor()
  await pc.mouse.move(140, 400)
  assert.ok(!dragged.equals(await canvas.screenshot()), 'moving without a held button turns the locked view')
  await pc.keyboard.press('l')
  await pc.waitForFunction(() => !document.pointerLockElement)
  await pc.keyboard.press('l')
  await pc.waitForFunction(() => !!document.pointerLockElement)
  await pc.keyboard.press('Escape')
  await pc.waitForFunction(() => !document.pointerLockElement)
  await phone.bringToFront()
  await phone.locator('.stick').waitFor()
  await phone.getByRole('button', {name: 'How to play'}).tap()
  const guide = phone.getByRole('dialog', {name: 'How to play'})
  await guide.waitFor()
  assert.match(await guide.innerText(), /360°/)
  await phone.keyboard.press('l')
  assert.equal(await phone.evaluate(() => !!document.pointerLockElement), false)
  await phone.setViewportSize({width: 390, height: 844})
  await guide.getByRole('button', {name: 'Done'}).tap()
  await phone.getByRole('button', {name: /Drop again/}).tap()
  await Promise.all([number(phone, 2), number(pc, 2)])
  await Promise.all([ready(pc), ready(phone)])
  await pc.locator('canvas').click({position:{x:460,y:290}})
  await pc.getByRole('button',{name:/Throw/}).waitFor()
  await pc.locator('canvas').click({button:'right',position:{x:460,y:290}})
  await phone.locator('.throw').waitFor({state:'hidden'})
  await phone.getByRole('button', {name: 'Drop again'}).tap()
  await Promise.all([number(phone, 3), number(pc, 3), ready(pc), ready(phone)])
  await phone.getByRole('button', {name: 'Pick up'}).tap()
  await pc.locator('.throw').waitFor()
  await phone.getByRole('button', {name: 'Throw'}).tap()
  await pc.locator('.throw').waitFor({state:'hidden'})
  await phone.getByRole('button', {name: 'Jump'}).tap()
  await phone.waitForFunction(() => parseFloat(document.querySelector('.meter strong').textContent) > 1)
  await Promise.all([ready(pc), ready(phone)])
  await pc.keyboard.press('r')
  await Promise.all([number(pc, 4), number(phone, 4)])
  await Promise.all([ready(pc), ready(phone)])
  await phone.getByRole('button',{name:'Restart as P2'}).tap()
  await Promise.all([number(pc,5),number(phone,5),pc.getByRole('button',{name:'Restart as P1'}).waitFor()])
  await Promise.all([ready(pc),ready(phone)])
  await pc.getByRole('button',{name:'Restart as P1'}).click()
  await Promise.all([number(pc,6),number(phone,6)])
  await phone.getByRole('button',{name:'Spar',exact:true}).tap()
  await pc.locator('.fight-state strong').filter({hasText:/P1.*P2/}).waitFor()
  await phone.locator('.fight-state strong').filter({hasText:/P2.*P1/}).waitFor()
  await Promise.all([ready(pc),ready(phone)])
  await pc.keyboard.press('Shift')
  await pc.getByRole('button',{name:/Kick/}).waitFor()
  await phone.getByRole('button',{name:/Punch/}).tap()
  await phone.getByRole('button',{name:/Kick/}).waitFor()
  await phone.getByRole('button',{name:'Push'}).tap()
  await pc.getByRole('button',{name:'Course',exact:true}).click()
  await Promise.all([number(pc,8),number(phone,8),ready(pc),ready(phone)])
  await phone.close()
  await pc.getByText('1/2').waitFor()
  await pc.reload()
  await ready(pc,35000)
  assert.equal(await pc.locator('canvas').count(), 1)
  // A reload can close the socket before the consented leave reaches the server.
  await pc.getByText('1/2').waitFor({timeout:35000})
  await pc.close()
  assert.deepEqual(errors, [])
})
