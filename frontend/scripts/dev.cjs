#!/usr/bin/env node
const os = require('os')
const { spawn } = require('child_process')

function getLanIp() {
  const nets = os.networkInterfaces()
  const candidates = []
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      const family = typeof net.family === 'string' ? net.family : net.family === 4 ? 'IPv4' : net.family
      if (family === 'IPv4' && !net.internal && net.address && !String(net.address).startsWith('169.254.')) {
        candidates.push({ name, address: net.address })
      }
    }
  }
  const preferred = candidates.find(c => /wi-?fi|wireless|wlan|ethernet|eth|lan/i.test(c.name)) || candidates[0]
  return preferred ? preferred.address : '127.0.0.1'
}

const ip = getLanIp()
let port = process.env.PORT || process.env.NEXT_PORT || '3000'

const args = ['node_modules/next/dist/bin/next', 'dev', '-H', '0.0.0.0', '-p', port]
const child = spawn(process.execPath, args, { stdio: ['inherit', 'pipe', 'pipe'] })

let printed = false
function maybePrint(line) {
  const m = line && line.match(/http:\/\/(?:localhost|0\.0\.0\.0):(\d+)/i)
  if (m) port = m[1]
  if (!printed && /- Local:/.test(line || '')) {
    console.log(`  - Network:      http://${ip}:${port}`)
    printed = true
  }
}

child.stdout.on('data', (d) => {
  const s = d.toString()
  process.stdout.write(s)
  s.split(/\r?\n/).forEach(maybePrint)
})
child.stderr.on('data', (d) => {
  const s = d.toString()
  process.stderr.write(s)
  s.split(/\r?\n/).forEach(maybePrint)
})
child.on('exit', (code) => process.exit(code))
