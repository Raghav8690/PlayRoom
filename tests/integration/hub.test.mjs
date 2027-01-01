import assert from 'node:assert/strict'
import {test, before, after} from 'node:test'
import {spawn} from 'node:child_process'
import {existsSync, mkdtempSync, readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'

const port = process.env.HUB_TEST_PORT || '17983'
const origin = 'http://127.0.0.1:'+port
const roomPath = '/games/fake-expert/'
const soloPath = '/games/escape-your-past/'
const brave = '/snap/brave/current/opt/brave.com/brave/brave'
const cutPath = '/games/perfect-cut/'
const movePath = '/games/one-move/'
const cloudflareBeacon = 'https://static.cloudflareinsights.com/beacon.min.js'
const errors = []
let server, browser

before(async () => {
  const scratch = mkdtempSync(join(tmpdir(),'playroom-'))
  server = spawn('node_modules/.bin/wrangler', [
    'dev','--local','-c','wrangler.hub.jsonc','-c','wrangler.jsonc',
    '--port',port,'--inspector-port','0','--persist-to',scratch,
  ],{env:{...process.env, WRANGLER_SEND_METRICS:'false', WRANGLER_LOG_PATH:scratch}, stdio:['ignore','pipe','pipe']})
  let log = ''
  const collect = chunk => { log += chunk }
  server.stdout.on('data',collect)
  server.stderr.on('data',collect)
  for (let i=0; i<150 && !log.includes('Ready on'); i++) {
    if (server.exitCode!==null) break
    await delay(100)
  }
  if (!log.includes('Ready on')) throw new Error(log)
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || (existsSync(brave) ? brave : undefined)})
})

after(async () => {
  await browser?.close()
  server?.kill('SIGTERM')
  assert.deepEqual(errors,[])
})

async function page(width = 1280,height = 860,options = {}) {
  const {skipConsent,...pageOptions} = options
  const p = await browser.newPage({baseURL:origin, viewport:{width,height},...pageOptions})
  // Most scenarios start from an already-consented visit so the cookie
  // banner does not cover game controls; consent-specific tests opt out.
  if (!skipConsent) await p.addInitScript(()=>{
    try { localStorage.setItem('playroom-consent-v1',JSON.stringify({analytics:true,ads:true,ts:0,version:1})) } catch {}
  })
  // Exercise the tags without sending test visits or room URLs to analytics providers.
  await p.route('https://www.googletagmanager.com/**',route=>route.fulfill({contentType:'application/javascript',body:''}))
  await p.route(cloudflareBeacon,route=>route.fulfill({contentType:'application/javascript',body:''}))
  p.setDefaultTimeout(8000)
  p.on('pageerror',e=>errors.push(e.message))
  return p
}
const button = (p,name) => p.getByRole('button',{name,exact:true})
async function capture(p,name) {
  if (!process.env.HUB_SCREENSHOTS) return
  await p.evaluate(()=>document.fonts.ready)
  await p.screenshot({path:join(process.env.HUB_SCREENSHOTS,name+'.png'),fullPage:true})
}

test('Google Search Console can fetch the original verification file without a redirect',async()=>{
  const file='google9a0ef45dcfb4f0a1.html'
  const original=readFileSync(file)
  assert.equal(original.toString(),'google-site-verification: '+file)
  const response=await fetch(origin+'/'+file,{redirect:'manual'})
  assert.equal(response.status,200)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),original)
  assert(!existsSync('dist-legacy/'+file))
})

test('the homepage and games load Google Tag Manager and Cloudflare Web Analytics once each',async()=>{
  const src='https://www.googletagmanager.com/gtm.js?id=GTM-NJ894ZQ5'
  const p=await page(1280,860,{skipConsent:true})
  const requests=[]
  p.on('request',r=>{
    if(r.url().startsWith('https://www.googletagmanager.com/') || r.url()===cloudflareBeacon) requests.push(r.url())
  })
  for(const path of ['/',soloPath,roomPath,cutPath,movePath]){
    await p.goto(path)
    assert.deepEqual(requests.splice(0).sort(),[cloudflareBeacon,src])
    const beacon=p.locator('body > script[data-cf-beacon]')
    assert.equal(await beacon.count(),1)
    assert.equal(await beacon.getAttribute('src'),cloudflareBeacon)
    assert.equal(await beacon.getAttribute('type'),'module')
    assert.deepEqual(JSON.parse(await beacon.getAttribute('data-cf-beacon')),{token:'90e134e7b53e4efb8ed909e2bc972cc4'})
    assert.equal(await p.locator('head > script[async][src="'+src+'"]').count(),1)
    assert(await p.evaluate(()=>{
      const layers=[...window.dataLayer].map(e=>Array.from(e))
      const consent=layers.find(e=>e[0]==='consent'&&e[1]==='default')
      const js=layers.find(e=>e[0]==='js')
      return Boolean(consent && js && js[1] instanceof Date && typeof window.gtag==='function' &&
        consent[2].ad_storage==='denied' && consent[2].analytics_storage==='denied' &&
        consent[2].ad_user_data==='denied' && consent[2].ad_personalization==='denied' &&
        layers.indexOf(consent)<layers.indexOf(js))
    }))
  }
  const legacy=readFileSync('dist-legacy/index.html','utf8')
  assert.equal(legacy.split(src).length-1,1)
  assert.equal(legacy.split(cloudflareBeacon).length-1,1)
  await p.close()
})

test('the public HTML and sitemap expose the same playable games without JavaScript',async()=>{
  const site='https://playroom.gamingworld.workers.dev'
  const p=await page(375,740,{javaScriptEnabled:false})
  const robots=await fetch(origin+'/robots.txt')
  assert.equal(robots.status,200)
  assert.match(await robots.text(),/Sitemap: https:\/\/playroom\.gamingworld\.workers\.dev\/sitemap\.xml/)
  const sitemap=await fetch(origin+'/sitemap.xml')
  assert.equal(sitemap.status,200)
  assert.match(sitemap.headers.get('content-type'),/xml/)
  const xml=await sitemap.text()
  const locations=await p.evaluate(text=>{
    const doc=new DOMParser().parseFromString(text,'application/xml')
    if(doc.querySelector('parsererror')) return []
    return [...doc.querySelectorAll('urlset > url > loc')].map(el=>el.textContent)
  },xml)
  await p.goto('/')
  const paths=await p.locator('.shelf a.game').evaluateAll(cards=>cards.map(card=>card.getAttribute('href')))
  assert(paths.length>=4)
  assert.deepEqual(locations,['/',...paths].map(path=>site+path))
  assert.equal(new Set(locations).size,locations.length)
  const titles=new Set(),descriptions=new Set(),images=new Set()
  for(const path of ['/',...paths]){
    const response=await p.goto(path+'?room=ABCD23&score=42&seed=5')
    assert.equal(response.status(),200)
    assert.equal(await p.locator('h1').count(),1)
    assert.equal(await p.locator('head > title').count(),1)
    assert.equal(await p.locator('head > meta[name=description]').count(),1)
    const title=await p.title()
    titles.add(title)
    const meta=selector=>p.locator(selector).getAttribute('content')
    const description=await meta('meta[name=description]')
    assert(description?.length>0)
    descriptions.add(description)
    assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),site+path)
    assert.equal(await meta('meta[property="og:url"]'),site+path)
    assert.equal(await meta('meta[property="og:title"]'),title)
    assert.equal(await meta('meta[property="og:description"]'),description)
    assert.equal(await meta('meta[name="twitter:title"]'),title)
    assert.equal(await meta('meta[name="twitter:description"]'),description)
    assert.equal((await meta('meta[name=robots]')).includes('noindex'),process.env.GITHUB_REF_NAME==='develop')
    const image=await meta('meta[property="og:image"]')
    assert.equal(new URL(image).origin,site)
    assert.equal(await meta('meta[name="twitter:image"]'),image)
    images.add(image)
    const preview=await fetch(origin+new URL(image).pathname)
    assert.equal(preview.status,200)
    assert.match(preview.headers.get('content-type'),/image\/png/)
    const data=Buffer.from(await preview.arrayBuffer())
    assert.equal(data.readUInt32BE(16),1200)
    assert.equal(data.readUInt32BE(20),630)
    const json=JSON.parse(await p.locator('script[type="application/ld+json"]').textContent())
    assert.equal(json['@context'],'https://schema.org')
    const item=type=>json['@graph'].find(o=>o['@type']===type)
    if(path==='/'){
      assert.equal(item('WebSite').name,'PlayRoom')
      assert.deepEqual(item('CollectionPage').mainEntity.itemListElement.map(entry=>entry.url),locations.slice(1))
    } else {
      const game=item('VideoGame')
      assert.equal(game.url,site+path)
      assert.equal(game.name,await p.locator('h1').innerText())
      assert(title.startsWith(game.name),path+' title should start with the game name')
      assert.equal(game.description,description)
      assert.equal(game.isAccessibleForFree,true)
      assert.equal(item('BreadcrumbList').itemListElement.at(-1).item,site+path)
      assert((await p.locator('article ol li').count())>=2)
      assert.equal(await p.locator('article a').first().getAttribute('href'),'/')
    }
  }
  for(const set of [titles,descriptions,images]) assert.equal(set.size,locations.length)
  const legacy=readFileSync('dist-legacy/index.html','utf8')
  assert.match(legacy,/name="robots" content="noindex, follow"/)
  assert(legacy.includes('rel="canonical" href="'+site+roomPath+'"'))
  await p.close()
})

test('legal and information pages are prerendered and linked, and the consent choice persists',async()=>{
  const site='https://playroom.gamingworld.workers.dev'
  const info=[
    ['/privacy-policy/','Privacy Policy','Google AdSense'],
    ['/terms/','Terms & Conditions','private'],
    ['/about/','About Us','Fake Expert'],
    ['/contact/','Contact Us','WhatsApp'],
  ]
  const nojs=await page(375,740,{javaScriptEnabled:false})
  await nojs.goto('/')
  assert.deepEqual(
    await nojs.locator('.site-footer nav a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),
    ['/about/','/contact/','/privacy-policy/','/terms/'])
  for(const [path,name,needle] of info){
    const response=await nojs.goto(path)
    assert.equal(response.status(),200)
    assert.equal(await nojs.locator('h1').count(),1)
    assert.equal(await nojs.locator('h1').innerText(),name)
    assert.equal(await nojs.locator('link[rel=canonical]').getAttribute('href'),site+path)
    assert((await nojs.locator('article').innerText()).includes(needle),path+' should mention '+needle)
    assert((await nojs.locator('article h2').count())>=2)
  }
  await nojs.close()
  const p=await page(1280,860,{skipConsent:true})
  await p.goto('/')
  const banner=p.getByRole('dialog',{name:'Cookie consent'})
  await banner.waitFor()
  await button(p,'Reject non-essential').click()
  await banner.waitFor({state:'detached'})
  assert.deepEqual(await p.evaluate(()=>{
    const c=JSON.parse(localStorage.getItem('playroom-consent-v1'));return [c.analytics,c.ads]
  }),[false,false])
  assert(await p.evaluate(()=>[...window.dataLayer].some(e=>e[0]==='consent'&&e[1]==='update'&&
    e[2].ad_storage==='denied'&&e[2].analytics_storage==='denied')))
  await button(p,'Cookie settings').click()
  await banner.waitFor()
  // Reopening from the footer lands directly in the preferences view.
  await p.getByLabel(/Analytics cookies/).check()
  await button(p,'Save choices').click()
  await banner.waitFor({state:'detached'})
  assert.deepEqual(await p.evaluate(()=>{
    const c=JSON.parse(localStorage.getItem('playroom-consent-v1'));return [c.analytics,c.ads]
  }),[true,false])
  await p.goto('/privacy-policy/')
  assert.equal(await p.getByRole('dialog',{name:'Cookie consent'}).count(),0)
  assert.equal(await p.locator('h1').innerText(),'Privacy Policy')
  await p.close()
})

test('hub entries stay independent, legacy invitations and errors route correctly',async()=>{
  const p = await page()
  await p.goto('/')
  await p.waitForSelector('.game')
  const logo = p.getByRole('img',{name:'PlayRoom',exact:true})
  await logo.evaluate(img=>img.decode())
  const title=p.getByRole('heading',{name:'Pick a game.',exact:true})
  const background=p.locator('.floaties')
  await title.waitFor()
  assert.equal(await background.getAttribute('aria-hidden'),'true')
  assert.equal(await background.evaluate(el=>getComputedStyle(el).pointerEvents),'none')
  for (const layer of [title,background]) {
    assert(await layer.evaluate(el=>el.getAnimations({subtree:true}).some(a=>a.playState==='running')))
  }
  const games = await p.locator('.game').evaluateAll(links=>links.map(a=>a.pathname))
  assert.equal(games.length,new Set(games).size)
  assert(games.includes(soloPath) && games.includes(roomPath) && games.includes(cutPath) && games.includes(movePath))
  await capture(p,'hub')
  await button(p,'How to play').click()
  assert(await background.evaluate(el=>el.getAnimations({subtree:true}).every(a=>a.playState==='paused')))
  await button(p,'Done').click()
  await p.setViewportSize({width:375,height:740})
  assert(await logo.isVisible())
  await capture(p,'mobile')
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await p.emulateMedia({reducedMotion:'reduce'})
  for (const layer of [title,background]) {
    assert.equal(await layer.evaluate(el=>el.getAnimations({subtree:true}).length),0)
  }
  let soloBundle
  for (const path of games) {
    await p.locator('a.game[href="'+path+'"]').click()
    await button(p,'How to play').click()
    const guide = p.getByRole('dialog',{name:'How to play'})
    await guide.waitFor()
    assert((await guide.getByRole('listitem').count()) >= 2)
    if (path === soloPath) {
      soloBundle=await p.locator('script[type="module"][src^="/assets/"]').getAttribute('src')
      const help = await guide.innerText()
      assert.match(help,/Invisibility · 5 s/)
      assert.match(help,/Diamond Rush · 8 s/)
      assert.match(help,/Barriers/)
      assert.match(help,/gold tunnel/)
      assert.match(help,/Chaos Core/)
      assert.match(help,/100 diamonds per board/)
      assert.match(help,/Shift or Space/)
    }
    await capture(p,path.split('/')[2]+'-guide')
    await button(p,'Done').click()
    await p.getByRole('link',{name:/All games/}).click()
    await p.waitForURL(origin+'/')
  }
  await p.goto('/?room=abC234&token=ignored')
  await p.getByLabel('Room code').waitFor()
  assert.equal(p.url(),origin+roomPath+'?room=ABC234')
  assert.equal(await p.getByLabel('Room code').inputValue(),'ABC234')
  for (const path of ['/games/missing/','/api/rooms-other','/api/missing','/assets/missing.js']) {
    assert.equal((await fetch(origin+path)).status,404)
  }
  assert.equal((await fetch(origin+'/api/rooms',{method:'POST',headers:{Origin:'https://example.org'}})).status,403)
  assert(soloBundle)
  for(const path of ['/',roomPath,cutPath,movePath]) assert(!(await (await fetch(origin+path)).text()).includes(soloBundle))
  await p.close()
})

test('Surprise me shuffles without navigating and lets the player reroll, dismiss or play',async()=>{
  const p = await page()
  await p.goto('/')
  const modal = p.getByRole('dialog',{name:'Surprise me'})
  const pick = modal.getByRole('link')
  await button(p,'Surprise me').click()
  await modal.getByText('Shuffling…').waitFor()
  assert.equal(await pick.count(),0)
  await capture(p,'shuffle')
  await pick.waitFor()
  const first = await pick.getAttribute('href')
  assert([roomPath,soloPath,cutPath,movePath].includes(first))
  assert.equal(p.url(),origin+'/')
  await modal.locator('.winner').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  await capture(p,'winner')
  await p.setViewportSize({width:375,height:670})
  await button(p,'Surprise me again').click()
  await modal.getByText('Shuffling…').waitFor()
  await pick.waitFor()
  assert.notEqual(await pick.getAttribute('href'),first)
  await modal.locator('.winner').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  await capture(p,'winner-phone')
  await button(p,'Choose manually').click()
  await modal.waitFor({state:'hidden'})
  assert.equal(p.url(),origin+'/')
  await button(p,'Surprise me').click()
  await p.keyboard.press('Escape')
  await modal.waitFor({state:'hidden'})
  await p.emulateMedia({reducedMotion:'reduce'})
  await button(p,'Surprise me').click()
  assert.equal(await modal.locator('.deck').count(),0)
  const target = await pick.getAttribute('href')
  await pick.click()
  await p.waitForURL(origin+target)
  await p.close()
})

test('solo movement, pause, loss, replay, sharing, retry and storage work offline after load',async()=>{
  const p = await page()
  const api = []
  p.on('request',r=>{if(r.url().includes('/api/')) api.push(r.method())})
  p.on('websocket',()=>api.push('socket'))
  await p.addInitScript(()=>{
    window.ghostVoices = 0
    const createOscillator = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function () {
      const osc = createOscillator.call(this)
      const start = osc.start.bind(osc)
      osc.start = time => {
        if (osc.type === 'triangle') window.ghostVoices++
        start(time)
      }
      return osc
    }
    // Capture the share intent locally instead of opening an OS share sheet.
    Object.defineProperty(navigator,'canShare',{value:()=>true})
    Object.defineProperty(navigator,'share',{value:async data=>{
      const card = await createImageBitmap(data.files[0])
      window.shared = [data.url,card.width,card.height]
      card.close()
    }})
  })
  await p.goto(soloPath+'?v=4&seed=12345&t=2844&n=9')
  await p.waitForSelector('canvas')
  await p.waitForFunction(()=>document.querySelector('canvas').getContext('2d').getImageData(1,1,1,1).data[3] > 0)
  await p.getByRole('textbox',{name:'Username'}).pressSequentially('Wasp')
  await button(p,'Frog').click()
  await button(p,'Play').waitFor()
  await capture(p,'solo')
  await p.setViewportSize({width:320,height:568})
  assert(await p.locator('.actions').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
  await button(p,'How to play').click()
  await button(p,'Done').click()
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await p.setViewportSize({width:390,height:820})
  const field=await p.locator('.stage').boundingBox()
  assert(field.width>=370 && field.height>590)
  await capture(p,'touch')
  await p.locator('button.edit-player').click()
  assert.equal(await p.getByRole('dialog').getByLabel('Username').inputValue(),'Wasp')
  await p.getByRole('dialog').getByLabel('Username').fill('Nova')
  await button(p,'Panda').click()
  await capture(p,'editor')
  await button(p,'Done').click()
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await p.context().setOffline(true)
  const stick = await p.locator('.surface').boundingBox()
  await p.mouse.move(stick.x+70,stick.y+45)
  await p.mouse.down()
  await p.mouse.move(stick.x+130,stick.y+45)
  await button(p,'Pause').waitFor()
  await p.mouse.up()
  await button(p,'Pause').click({trial:true})
  await button(p,'How to play').click()
  await p.keyboard.press('Escape')
  await button(p,'Resume').waitFor()
  await button(p,'Restart').click()
  await button(p,'Play').click()
  await button(p,'Try again').waitFor({timeout:18000})
  assert.equal(await p.locator('.result').innerText(),'10.00 s')
  assert.equal(await p.evaluate(()=>window.ghostVoices),4)
  assert.match(await p.locator('.loser').innerText(),/Nova/)
  await capture(p,'lost')
  await p.getByText('Save image').waitFor()
  await button(p,'Challenge a friend').click()
  await p.waitForFunction(()=>window.shared)
  assert.deepEqual(await p.evaluate(()=>window.shared),[origin+soloPath+'?v=4&seed=12345&t=600&n=0',1080,1920])
  await button(p,'Watch last 5 s').click()
  await button(p,'Stop replay').click()
  await button(p,'Try again').click()
  await p.keyboard.down('ArrowRight')
  await button(p,'Pause').click()
  await p.keyboard.up('ArrowRight')
  await button(p,'Resume').waitFor()
  assert.deepEqual(api,[])
  await button(p,'Sound on').click()
  await p.context().setOffline(false)
  await p.reload()
  await button(p,'Sound off').waitFor()
  await p.locator('button.edit-player').click()
  assert.equal(await p.getByRole('dialog').getByLabel('Username').inputValue(),'Nova')
  assert.equal(await button(p,'Panda').getAttribute('aria-pressed'),'true')
  await button(p,'Done').click()
  await p.locator('.best').click()
  await p.getByText('10.00 s · 0 pts').waitFor()
  await button(p,'Done').click()
  await button(p,'New arena').click()
  assert(!new URL(p.url()).searchParams.has('t'))
  await p.close()
})

test('touch input works in landscape and a cancelled gesture returns to neutral',async()=>{
  const p=await page(740,360,{hasTouch:true,isMobile:true})
  p.setDefaultTimeout(6000)
  await p.goto(soloPath+'?v=4&seed=12345')
  await p.waitForSelector('canvas')
  const stick = await p.locator('.surface').boundingBox()
  const session = await p.context().newCDPSession(p)
  const touch = (type,x) => session.send('Input.dispatchTouchEvent',{type,
    touchPoints:x ? [{x:stick.x+x,y:stick.y+45}] : []})
  await touch('touchStart',60)
  await touch('touchMove',120)
  await button(p,'Pause').waitFor()
  await touch('touchCancel')
  await p.waitForFunction(()=>!document.querySelector('.surface').dataset.active)
  const pad=await p.locator('.joystick').boundingBox()
  const boost=button(p,'Hold to boost')
  const turbo=await boost.boundingBox()
  assert(pad.y+pad.height<=360 && turbo.y+turbo.height<=360)
  const thumb={id:2,x:pad.x+pad.width/2+22,y:pad.y+pad.height/2}
  const finger={id:3,x:turbo.x+turbo.width/2,y:turbo.y+turbo.height/2}
  const multi=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  await multi('touchStart',thumb)
  await multi('touchStart',thumb,finger)
  await p.waitForSelector('.booster[aria-pressed="true"]')
  await capture(p,'boost')
  await multi('touchEnd',finger)
  await p.waitForSelector('.booster[aria-pressed="false"]')
  assert.equal(await p.locator('.joystick').getAttribute('data-active'),'true')
  await multi('touchStart',thumb,finger)
  await p.waitForSelector('.booster[aria-pressed="true"]')
  await multi('touchCancel')
  await p.waitForSelector('.booster[aria-pressed="false"]')
  assert.equal(await p.locator('.joystick').getAttribute('data-active'),null)
  await capture(p,'landscape')
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  assert(await p.locator('.effects').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
  await button(p,'Pause').tap()
  await button(p,'Resume').tap()
  await button(p,'Pause').waitFor()
  await p.close()
})

test('100 diamonds unlock the tunnel and a slow frame on arrival does not pause play',async()=>{
  const p=await page(390,820)
  const start=new Date('2026-01-01T00:00:00Z')
  await p.clock.install({time:start})
  await p.clock.pauseAt(new Date(+start+10000))
  await p.goto(soloPath+'?v=4&seed=1')
  await p.clock.runFor(100)

  // Recorded route for seed 1, one direction per 200 ms. Drive the real game
  // through keyboard input, including boost, pickups, ghosts and the crossing.
  const moves='↗↑←↙↖↑↗↑↗↙↙→→↙←↙↓↓↗→→↓↙↙↙↖←→↘→↗↗↘→↘↑↑↑→←↙←←←↑↗↗↙↙←↙←↙→↓↓↓↘↓↓' +
    '↖↖↗↑↗↙↙↓↓↓→→↗↗→↗↗↖↖↑↗↗→↘↘↘↙←↓→↑↑↑←←↙←←↓↖↖↙↓↘→↘↙↓←→↘↘←←←←←↗→↗' +
    '↘↑↗↑→↑↗↑←←↑↖↑←↘↓→→↗→↑↗↗↑→↑↑←↑←←↖←←→→↓↘→→↓↗↗←↖←↘↓↘↓↓↓↓↓→↙↓↘↓←' +
    '↗↑↗↑↖↓↓↘↙↙↖↑↖←↙←↓↓↓↙↘↓↖↗↖←↖↙↙'
  const keys={'←':'a','→':'d','↑':'w','↓':'s','↖':'aw','↗':'dw','↙':'as','↘':'ds'}
  const count=p.locator('[title="Board diamonds"]')
  await p.keyboard.down('Shift')
  let held=''
  for(const [i,move] of [...moves].entries()) {
    for(const key of held) if(!keys[move].includes(key)) await p.keyboard.up(key)
    for(const key of keys[move]) if(!held.includes(key)) await p.keyboard.down(key)
    held=keys[move]
    await p.clock.fastForward(200)
    if(i===moves.length-4) {
      assert.match(await count.textContent(),/99\/100/)
      assert.doesNotMatch(await p.locator('.effects').innerText(),/gold tunnel/)
    }
    if(i===moves.length-2) {
      assert.match(await count.textContent(),/100\/100/)
      assert.match(await p.locator('.effects').innerText(),/gold tunnel/)
      await capture(p,'tunnel')
    }
  }
  for(const key of held) await p.keyboard.up(key)
  await p.keyboard.up('Shift')
  assert.match(await p.locator('.destination').innerText(),/Crush Club/)
  const time=p.locator('[title="Survival time"]')
  const frozen=await time.innerText()
  await p.clock.fastForward(200)
  assert.equal(await time.innerText(),frozen)
  await capture(p,'crossing')
  for(let i=0;i<8;i++) await p.clock.fastForward(200)
  assert.match(await p.locator('.map').innerText(),/Crush Club/)
  assert.equal(await p.locator('.destination').count(),0)
  assert.equal(await count.textContent(),'Diamonds0/100')
  assert.equal(await p.locator('.score').innerText(),'1000 pts')
  assert.match(await p.locator('[title="Ghosts"]').textContent(),/0\/6/)
  await p.clock.fastForward(800)
  assert.equal(await p.locator('main').getAttribute('class'),'playing')
  await p.keyboard.down('Space')
  await p.keyboard.down('ArrowUp')
  await p.clock.fastForward(200)
  assert.equal(await p.locator('.booster').getAttribute('aria-pressed'),'true')
  await p.keyboard.up('Space')
  await p.clock.fastForward(200)
  assert.equal(await p.locator('.booster').getAttribute('aria-pressed'),'false')
  assert.notEqual(await time.innerText(),frozen)
  await capture(p,'second-board')
  await p.close()
})

test('a four-player room survives refresh and plays through a decisive vote via the gateway',async()=>{
  const players = []
  let code
  for (let i=0;i<4;i++) {
    const p = await page()
    players.push(p)
    await p.goto(roomPath+(i?'?room='+code:''))
    if (!i) await p.getByText('Create private room →').click()
    await p.getByLabel('Nickname').fill('Guest '+i)
    await button(p,'Enter private lobby').click()
    await p.getByText('Private lobby',{exact:true}).waitFor()
    if (!i) {
      code = await p.locator('.meta strong').innerText()
      assert.match(code,/^[A-Z2-9]{6}$/)
      await p.reload()
      await p.getByText('Private lobby',{exact:true}).waitFor()
      await p.getByLabel('Rounds per game').selectOption('1')
    }
    await button(p,'Ready up').click()
    await button(p,'Unready').waitFor()
  }
  await button(players[0],'Start match').click()
  const roles = await Promise.all(players.map(p=>p.locator('.role-tag').innerText()))
  const fake = roles.indexOf('Fake Expert')
  assert.equal(roles.filter(r=>r==='Real Expert').length,3)
  assert(fake>=0)
  const topics = await Promise.all(players.map(p=>p.locator('.topic-tag').innerText()))
  assert.equal(topics.filter(t=>t===topics[fake]).length,1)
  // The reactions panel sits opposite the leaderboard, and choosing a clip
  // plays it for the room immediately — there is no separate play button.
  assert.equal(await players[0].getByRole('button',{name:'Play for room'}).count(),0)
  await players[0].locator('.reaction-panel summary').click()
  await players[0].getByLabel('Sound clip').selectOption('buzzer')
  await players[1].getByText(/played Buzzer/).waitFor()
  // The role/topic brief highlights once, auto-hides after 5s, and the
  // "Click to view" toggle brings it back.
  await players[0].waitForFunction(()=>document.querySelector('.role-tag')?.textContent.includes('••'))
  assert.equal(await players[0].locator('.topic-tag').innerText(),'••••••')
  await button(players[0],'Show role and topic').click()
  assert.equal(await players[0].locator('.role-tag').innerText(),roles[0])
  assert.equal(await players[0].locator('.topic-tag').innerText(),topics[0])
  for(const p of players) {
    await p.locator('textarea:not([readonly])').fill('Example clue')
    await button(p,'Lock clue').click()
  }
  for(const [i,p] of players.entries()) {
    await p.locator('label').filter({hasText:'Guest '+(i===fake ? (i+1)%4 : fake)}).click()
    await button(p,'Lock vote').click()
  }
  for (const p of players) {
    await p.getByText('Game complete',{exact:true}).waitFor()
    await p.close()
  }
})

test('Perfect Cut handles misses, retries, a seeded five and sharing offline',async()=>{
  const p=await page()
  const requests=[]
  p.on('request',r=>{if(r.url().includes('/api/')) requests.push(r.url())})
  p.on('websocket',()=>requests.push('socket'))
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'canShare',{value:()=>true})
    Object.defineProperty(navigator,'share',{value:async data=>{
      const image=await createImageBitmap(data.files[0])
      window.shared=[data.url,image.width,image.height]
      image.close()
    }})
  })
  await p.goto(cutPath+'?v=1&mode=five&seed=12345&score=0.01')
  const board=p.locator('canvas')
  await board.waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const first=await board.getAttribute('aria-label')
  await capture(p,'cut')
  await p.context().setOffline(true)
  async function swipe(x) {
    const r=await board.boundingBox()
    const middle=r.x+r.width*x
    await p.mouse.move(middle,r.y+r.height*.08)
    await p.mouse.down()
    await p.mouse.move(middle,r.y+r.height*.92,{steps:4})
    await p.mouse.up()
  }
  await swipe(.04)
  await p.getByText('Try that again').waitFor()
  assert.equal(await p.locator('.stats strong').innerText(),'0.00')
  for(let i=0;i<5;i++) {
    await swipe(.5)
    await p.locator('.result').waitFor()
    assert.equal(await p.locator('.progress li:not(:has(svg))').count(),i+1)
    if(i<4) await button(p,'Next cut').click()
  }
  const total=await p.locator('.stats strong').innerText()
  assert(Number(total)>0 && Number(total)<=500)
  await p.getByText('You beat the target!').waitFor()
  await p.getByText('Save image').waitFor()
  await button(p,'Challenge a friend').click()
  await p.waitForFunction(()=>window.shared)
  assert.deepEqual(await p.evaluate(()=>window.shared),[origin+cutPath+'?v=1&mode=five&seed=12345&score='+total,1080,1350])
  await capture(p,'cut-complete')
  await button(p,'Play again').click()
  assert.equal(await board.getAttribute('aria-label'),first)
  assert.equal(await p.locator('.stats strong').innerText(),'0.00')
  await p.context().setOffline(false)
  await p.reload()
  await button(p,'Best '+total).click()
  await p.getByText('Best five · '+total+' / 500').waitFor()
  await button(p,'Done').click()
  assert.deepEqual(requests,[])
  await p.close()
})

test('Perfect Cut touch cancellation, portrait and landscape aim, practice controls and reset',async()=>{
  const p=await page(390,844,{hasTouch:true,isMobile:true})
  p.setDefaultTimeout(6500)
  await p.goto(cutPath)
  await p.waitForSelector('canvas')
  await capture(p,'cut-phone')
  await button(p,'Practice').tap()
  const canvas=p.locator('canvas')
  const session=await p.context().newCDPSession(p)
  const touch=(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
  const r=await canvas.boundingBox()
  const x=r.x+r.width/2
  await touch('touchStart',{x,y:r.y+18})
  await touch('touchMove',{x,y:r.y+r.height-18})
  await touch('touchCancel')
  assert.equal(await p.locator('.result').count(),0)
  await touch('touchStart',{x,y:r.y+18})
  await touch('touchMove',{x,y:r.y+r.height-18})
  await capture(p,'cut-drag')
  await touch('touchEnd')
  await button(p,'Retry').waitFor()
  const score=await p.locator('.stats strong').innerText()
  assert(Number(score)>99.9)
  if(process.env.HUB_SCREENSHOTS) await delay(460)
  await capture(p,'cut-split')
  await button(p,'Retry').tap()
  await button(p,'Retry').waitFor({state:'hidden'})
  await button(p,'Next practice shape').tap()
  await p.locator('.browse').getByText('Pizza',{exact:true}).waitFor()
  for(const [width,height] of [[320,568],[375,667],[568,320],[740,360]]) {
    await p.setViewportSize({width,height})
    // Chromium can deliver resize after setViewportSize resolves. Let the board
    // cancel unfinished strokes before checking layout or starting a new aim.
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
    assert(await canvas.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
    await capture(p,'cut-'+width)
  }
  await canvas.focus()
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('Enter')
  await p.locator('.result').waitFor()
  await p.locator('button.best').tap()
  p.once('dialog',dialog=>dialog.accept())
  await button(p,'Reset records').tap()
  await button(p,'Done').tap()
  await button(p,'Best 0.00').waitFor()
  await p.close()
})

test('One Move supports touch cancellation, a single offline launch, retry and a shared challenge',async()=>{
  const p=await page(390,844,{hasTouch:true,isMobile:true})
  const requests=[]
  p.on('request',r=>{if(r.url().includes('/api/')) requests.push(r.url())})
  p.on('websocket',()=>requests.push('socket'))
  await p.addInitScript(()=>Object.defineProperty(navigator,'share',{value:async data=>{window.shared=data.url}}))
  await p.goto(movePath+'?v=2&board=1&score=200&seed=0')
  const canvas=p.getByLabel('Marble launcher')
  await canvas.waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const launch=p.getByRole('button',{name:/^Launch/})
  for(const [width,height] of [[320,568],[375,667],[568,320],[740,360],[390,844]]) {
    await p.setViewportSize({width,height})
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
    for(const el of [canvas,launch]) {
      assert(await el.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),width+'px')
    }
  }
  await capture(p,'move-phone')
  await p.context().setOffline(true)
  const session=await p.context().newCDPSession(p)
  const touch=(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
  const r=await canvas.boundingBox()
  const start={x:r.x+r.width/2,y:r.y+r.height/3}
  // Aim 13 degrees left of vertical from the launcher centre.
  const end={x:r.x+r.width*148/480,y:r.y+r.height*492/620}
  await touch('touchStart',start)
  await touch('touchMove',end)
  await touch('touchCancel')
  await launch.waitFor()
  await touch('touchStart',start)
  await touch('touchMove',end)
  await touch('touchEnd')
  await button(p,'Reset').waitFor()
  await canvas.tap()
  await button(p,'How to play').tap()
  const hits=await p.locator('.hit b').innerText()
  await delay(160)
  assert.equal(await p.locator('.hit b').innerText(),hits)
  await button(p,'Done').tap()
  await p.getByText('Board cleared!').waitFor({timeout:16000})
  await p.locator('.ticket').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  await capture(p,'move-result')
  for(const [width,height] of [[320,568],[568,320],[390,844]]) {
    await p.setViewportSize({width,height})
    assert(await p.locator('.summary').evaluate(el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight))
  }
  const score=parseInt(await p.locator('.ticket strong').innerText())
  assert(score>200)
  await p.getByText('Target beaten! · 200 pts').waitFor()
  await button(p,'Challenge a friend').tap()
  const url=origin+movePath+'?v=2&board=1&score='+score+'&seed=0'
  assert.equal(await p.evaluate(()=>window.shared),url)
  await button(p,'Retry').tap()
  assert.match(await launch.innerText(),/347°/)
  await canvas.focus()
  await p.keyboard.press('ArrowRight')
  assert.match(await launch.innerText(),/348°/)
  await p.keyboard.press('Shift+ArrowRight')
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('ArrowRight')
  assert.match(await launch.innerText(),/\b0°/)
  await p.keyboard.press('ArrowLeft')
  assert.match(await launch.innerText(),/359°/)
  await p.keyboard.press('Space')
  await button(p,'Reset').tap()
  await button(p,'Next level').tap()
  await p.getByText('Split decision',{exact:true}).waitFor()
  assert.equal(p.url(),origin+movePath+'?v=2&board=2')
  await p.context().setOffline(false)
  await p.goto(url)
  await p.getByText('Best '+score,{exact:true}).waitFor()
  await p.getByText('Beat '+score+' pts').waitFor()
  assert.deepEqual(requests,[])
  await p.close()
})

test('One Move locks direct links, saves faces and only skips after an explicit choice',async()=>{
  const p=await page(375,667)
  await p.addInitScript(()=>{
    window.copies=[]
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
      if(window.blocked) throw new Error('No clipboard')
      window.copies.push(text)
    }}})
    Object.defineProperty(navigator,'share',{value:async data=>{
      if(window.cancelShare) throw new DOMException('Cancelled','AbortError')
      window.invite=data.url
    }})
  })
  await p.goto(movePath+'?v=2&board=30')
  await p.getByText('First domino',{exact:true}).waitFor()
  assert.equal(await button(p,'Next level').count(),0)
  await button(p,'Choose level').click()
  const levels=p.getByRole('dialog',{name:'Levels'})
  assert.equal(await levels.locator('button:disabled').count(),29)
  await button(p,'Close').click()
  await button(p,'Choose face').click()
  assert.equal(await p.locator('.faces button').count(),8)
  await button(p,'Chill').click()
  await p.reload()
  await button(p,'Choose face').click()
  assert.equal(await button(p,'Chill').getAttribute('aria-pressed'),'true')
  await capture(p,'move-faces')
  await button(p,'Close').click()
  await button(p,'Skip').click()
  await p.getByText('Game link copied!').waitFor()
  assert.deepEqual(await p.evaluate(()=>window.copies),[origin+movePath])
  assert.equal(await p.evaluate(()=>window.invite),undefined)
  const whatsapp=p.getByRole('link',{name:'Share on WhatsApp'})
  assert(await whatsapp.locator('svg').isVisible())
  const invite=new URL(await whatsapp.getAttribute('href'))
  assert.equal(invite.origin+invite.pathname,'https://wa.me/')
  assert.equal(invite.searchParams.get('text'),'Play One Move on PlayRoom! Can you beat my chain reaction?\n'+origin+movePath)
  assert.equal(await p.locator('a[href^="mailto:"]').count(),0)
  await capture(p,'move-invite')
  await button(p,'Close').click()
  await p.getByText('First domino',{exact:true}).waitFor()
  await p.evaluate(()=>{window.blocked=true})
  await button(p,'Skip').click()
  await p.getByText('Select the link to copy it manually.').waitFor()
  assert.equal(await p.getByLabel('Game link').inputValue(),origin+movePath)
  await button(p,'Skip without sharing').click()
  await p.getByText('Split decision',{exact:true}).waitFor()
  assert.equal(await p.evaluate(()=>window.invite),undefined)
  await p.reload()
  await p.getByText('Split decision',{exact:true}).waitFor()
  await button(p,'Choose level').click()
  assert.equal(await levels.locator('button:disabled').count(),28)
  assert.match(await levels.locator('.levels button').first().textContent(),/skipped/i)
  await button(p,'Close').click()
  await button(p,'Skip').click()
  await p.evaluate(()=>{window.cancelShare=true})
  await button(p,'Share game & skip').click()
  await p.getByRole('dialog',{name:'Skip level 2?'}).waitFor()
  await p.evaluate(()=>{window.cancelShare=false})
  await button(p,'Share game & skip').click()
  await p.getByText('Downhill jam',{exact:true}).waitFor()
  assert.equal(await p.evaluate(()=>window.invite),origin+movePath)
  await p.goto(movePath)
  await p.getByText('Downhill jam',{exact:true}).waitFor()
  await p.close()
})

test('One Move can launch upward but a missed goal never unlocks a level',async()=>{
  const p=await page()
  await p.goto(movePath+'?v=2&board=1&seed=0')
  const canvas=p.getByLabel('Marble launcher')
  const r=await canvas.boundingBox()
  await p.mouse.move(r.x+r.width/2,r.y+8)
  await p.mouse.down()
  await p.getByText('180°',{exact:true}).waitFor()
  await capture(p,'move-bank')
  await p.mouse.up()
  await button(p,'Reset').waitFor()
  assert.equal(await button(p,'Skip').count(),0)
  await p.locator('.ticket').waitFor({timeout:16000})
  assert.equal(await button(p,'Next').count(),0)
  assert.equal(await button(p,'Next level').count(),0)
  await button(p,'Choose level').click()
  assert.equal(await p.locator('.levels button:disabled').count(),29)
  await p.close()
})

test('One Move offers WhatsApp without native sharing and waits for Continue',async()=>{
  const p=await page(320,568)
  await p.addInitScript(()=>Object.defineProperty(navigator,'share',{value:undefined}))
  await p.goto(movePath)
  await button(p,'Skip').click()
  const link=p.getByRole('link',{name:'Share on WhatsApp'})
  assert(await link.locator('svg').isVisible())
  await capture(p,'move-whatsapp')
  // Keep the invitation inside the test browser without contacting WhatsApp.
  await p.context().route('https://wa.me/**',route=>route.fulfill({status:200,body:'Test invitation'}))
  const [popup]=await Promise.all([p.waitForEvent('popup'),link.click()])
  assert.equal(popup.url(),await link.getAttribute('href'))
  await popup.close()
  assert.equal(p.url(),origin+movePath)
  await button(p,'Continue to level 2').click()
  await p.getByText('Split decision',{exact:true}).waitFor()
  await p.close()
})
