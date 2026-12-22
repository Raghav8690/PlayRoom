// Local only. Run a separate room process. Never add the lab to the public Vite inputs.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {createServer, preview} from 'vite'

const service = fork(new URL('../services/roughhouse/dist/main.js', import.meta.url))
const endpoint = {host: '127.0.0.1', port: 5190, strictPort: true}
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
  if (process.argv.includes('--preview')) {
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
