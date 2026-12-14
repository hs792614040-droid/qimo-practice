const http = require('node:http')
const { BlockList, isIPv4 } = require('node:net')
const { networkInterfaces } = require('node:os')
const { randomBytes } = require('node:crypto')
const { readFileSync } = require('node:fs')
const { dirname, join } = require('node:path')

const port = 8717

function pickNetwork(interfaces) {
  const wifi = /wi-?fi|wlan|无线/i
  const virtual = /virtual|vmware|vethernet|hyper-v|vpn|docker|wsl|tailscale|zerotier|loopback|蓝牙|bluetooth/i
  const names = Object.keys(interfaces).filter(name => !virtual.test(name))
  names.sort((a, b) => Number(wifi.test(b)) - Number(wifi.test(a)))
  for (const name of names) {
    for (const { address, internal, cidr } of interfaces[name]) {
      if (internal || !isIPv4(address) || !cidr) continue
      const prefix = Number(cidr.split('/')[1])
      const min = address.startsWith('10.') ? 8 : /^172\.(1[6-9]|2\d|3[01])\./.test(address) ? 12 :
        address.startsWith('192.168.') ? 16 : 32
      if (prefix >= min && prefix <= 30) return { address, prefix }
    }
  }
}

function createQuizServer({address, prefix}, route) {
  const subnet = new BlockList()
  subnet.addSubnet(address, prefix)
  const html = readFileSync(join(__dirname, '..', '期末练习题.html'))
  return http.createServer((request, response) => {
    // Only this session's exact URL can return the in-memory quiz. Never resolve user paths.
    if (request.method !== 'GET' || request.url !== route || !subnet.check(request.socket.remoteAddress)) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff'
    })
    response.end(html)
  })
}

function showCode(url) {
  try {
    const qr = require(join(dirname(process.execPath), 'node_modules', 'npm', 'node_modules', 'qrcode-terminal'))
    qr.generate(url, {small:true}, code => {
      const rows = code.trimEnd().split('\n')
      const margin = '█'.repeat(rows[0].length + 6)
      console.log([margin, margin, ...rows.map(row => '███' + row + '███'), margin, margin].join('\n'))
    })
  } catch {
    console.log('无法显示二维码，请在手机浏览器中输入下方网址。')
  }
}

function start() {
  const net = pickNetwork(networkInterfaces())
  if (!net) {
    console.error('未找到可用的局域网。请让电脑和手机连接同一个 Wi-Fi，再双击启动。')
    process.exitCode = 1
    return
  }
  const route = '/' + randomBytes(12).toString('base64url')
  const server = createQuizServer(net, route)
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? '端口已占用，请先关闭之前的扫码窗口。' : '无法启动扫码练习，请检查网络连接。')
    process.exitCode = 1
  })
  server.listen(port, net.address, () => {
    const url = 'http://' + net.address + ':' + port + route
    console.log('用同一 Wi-Fi 下的 iPhone 相机扫码，在 Safari 打开。')
    showCode(url)
    console.log(url)
    console.log('在页面内切换题库。关闭此窗口即可停止分享。')
  })
}

if (require.main === module) start()
module.exports = {pickNetwork, createQuizServer, showCode}
