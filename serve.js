/**
 * 本地静态文件服务器 — My Daily Life
 * 运行: node serve.js
 * 然后手机浏览器访问 http://<电脑IP>:3000
 */
const http = require('http');
const fs   = require('fs');
const path = require('path');
const os   = require('os');

const PORT = 3000;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css' : 'text/css',
  '.js'  : 'application/javascript',
  '.json': 'application/json',
  '.png' : 'image/png',
  '.jpg' : 'image/jpeg',
  '.svg' : 'image/svg+xml',
  '.ico' : 'image/x-icon',
  '.wav' : 'audio/wav',
  '.webmanifest': 'application/manifest+json',
};

function getLocalIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) ips.push(net.address);
    }
  }
  return ips;
}

const server = http.createServer((req, res) => {
  // 去掉 query string
  let urlPath = req.url.split('?')[0];
  // 默认首页
  if (urlPath === '/') urlPath = '/index.html';

  const filePath = path.join(ROOT, urlPath);
  const ext = path.extname(filePath).toLowerCase();

  // 安全检查：不允许跳出目录
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      console.log(`  404  ${urlPath}`);
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found: ' + urlPath);
      return;
    }
    const ct = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': ct,
      'Cache-Control': 'no-cache',
      // 允许 Service Worker 在局域网 http 下工作
      'Service-Worker-Allowed': '/',
    });
    res.end(data);
    console.log(`  200  ${urlPath}`);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLocalIPs();
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║      My Daily Life — 本地服务器已启动      ║');
  console.log('╠══════════════════════════════════════════╣');
  console.log(`║  本机访问:  http://localhost:${PORT}           ║`);
  ips.forEach(ip => {
    const addr = `http://${ip}:${PORT}`;
    const pad  = ' '.repeat(Math.max(0, 42 - addr.length));
    console.log(`║  手机访问:  ${addr}${pad}║`);
  });
  console.log('╠══════════════════════════════════════════╣');
  console.log('║  手机与电脑须在同一个 WiFi 网络下            ║');
  console.log('║  按 Ctrl+C 停止服务器                       ║');
  console.log('╚══════════════════════════════════════════╝\n');
});
