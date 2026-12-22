import {startServer} from './server.js'

await startServer(2567)
console.log('Roughhouse drop test listening on 127.0.0.1:2567')
process.send?.('ready')
