import {Server, matchMaker} from '@colyseus/core'
import {WebSocketTransport} from '@colyseus/ws-transport'
import {DropRoom, PrivateSparRoom, browserOrigin, allowed} from './room.js'
import {physicsReady} from './physics.js'

export async function startServer(port: number) {
  await physicsReady
  matchMaker.controller.getCorsHeaders = () => ({'Access-Control-Allow-Origin': browserOrigin})
  const transport = new WebSocketTransport({
    beforeUpgrade(request) {
      if (!allowed(request.headers)) return new Response('Origin not allowed', {status: 403})
    }
  })
  const server = new Server({transport, greet: false})
  server.define('drop_test', DropRoom)
  server.define('private_spar', PrivateSparRoom)
  // Propagate a busy port to the local launcher instead of starting an unusable page.
  try {
    await Promise.race([
      server.listen(port, '127.0.0.1'),
      new Promise<never>((_, reject) => transport.server!.once('error', reject))
    ])
  } catch (error) {
    await server.gracefullyShutdown(false)
    throw error
  }
  return server
}
