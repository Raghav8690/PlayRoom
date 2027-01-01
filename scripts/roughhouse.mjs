// Private playtest launcher. Run the room process behind the lab's HTTP and WebSocket proxy.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {networkInterfaces} from 'node:os'
import {createServer, preview} from 'vite'

const args=process.argv.slice(2)
const hostIndex=args.indexOf('--host')
const host=hostIndex<0 ? '127.0.0.1' : args[hostIndex+1]
if (hostIndex>=0 && (!host || !Object.values(networkInterfaces()).flat()
  .some(item=>item?.family==='IPv4' && item.address===host))) {
  throw new Error('Choose one of this machine’s IPv4 addresses for --host.')
}
const endpoint = {
  host, port: 5190, strictPort: true,
  proxy: {
    '/roughhouse-room': {
      target:'http://127.0.0.1:2567', ws:true,
      rewrite:path=>path.replace(/^\/roughhouse-room/,'')
    }
  }
}
const service = fork(new URL('../services/roughhouse/dist/main.js', import.meta.url), {
  env:{...process.env,ROUGHOUSE_BROWSER_ORIGIN:'http://'+host+':5190'}
})
const config = {root: 'dev/roughhouse', configFile: false, publicDir: false}
let page
async function stop(code) {
  service.kill()
  await page?.close()
  process.exitCode = code
}
process.once('SIGINT', () => stop(0))
process.once('SIGTERM', () => stop(0))
service.once('exit', code => { if (!service.killed) void stop(code || 1) })
try {
  await Promise.race([
    once(service, 'message'),
    once(service, 'exit').then(() => { throw new Error('Room process stopped before startup') })
  ])
  if (args.includes('--preview')) {
    page = await preview({...config, preview: endpoint})
  } else {
    page = await createServer({
      ...config, server: endpoint,
      optimizeDeps: {include: ['react/jsx-dev-runtime']}
    })
    await page.listen()
  }
  page.printUrls()
  process.send?.('ready')
} catch (error) {
  await stop(1)
  throw error
}
