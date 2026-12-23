// Local benchmark only: serves HTTP and HTTPS on one port and forwards to the app on 3000.
const net = require('node:net')
const tls = require('node:tls')
const selfsigned = require('selfsigned')

const pems = selfsigned.generate([{ name: 'commonName', value: 'localhost' }], { days: 30, keySize: 2048 })
const secureContext = tls.createSecureContext({ key: pems.private, cert: pems.cert })

function forward (client) {
  const app = net.connect(3000, 'localhost')
  client.pipe(app).pipe(client)
  client.on('error', () => app.destroy())
  app.on('error', () => client.destroy())
}

net.createServer((socket) => {
  socket.on('error', () => {})
  socket.once('data', (first) => {
    socket.pause()
    socket.unshift(first)
    if (first[0] !== 22) return forward(socket) // plain HTTP
    const secure = new tls.TLSSocket(socket, { isServer: true, secureContext })
    secure.on('error', () => socket.destroy())
    forward(secure)
  })
}).listen(3443, '127.0.0.1', () => console.log('https://localhost:3443 and http://localhost:3443 -> :3000'))
