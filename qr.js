/**
 * 局域网二维码生成工具
 * 自动获取本机 IP，生成二维码，用手机扫一扫即可访问
 * 使用方式：node qr.js
 * 默认端口 3000，可自定义：node qr.js 8080
 */

const os = require('os');
const http = require('http');
const fs = require('fs');
const path = require('path');

// ===== 获取局域网 IP =====
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      // 跳过内部回环地址和 IPv6
      if (net.family === 'IPv4' && !net.internal) {
        // 优先选 192.168.x.x 或 10.x.x.x 这种局域网地址
        if (net.address.startsWith('192.168.') || net.address.startsWith('10.') || net.address.startsWith('172.')) {
          return net.address;
        }
      }
    }
  }
  // 没找到就返回第一个非内部 IPv4
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

// ===== 生成二维码 HTML =====
function generateQRHtml(url) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
  <title>扫码访问 · 局域网</title>
  <script src="https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js"><\/script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    }
    .card {
      background: rgba(255,255,255,0.95);
      border-radius: 20px;
      padding: 40px 50px;
      text-align: center;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      backdrop-filter: blur(10px);
      max-width: 400px;
      width: 90%;
    }
    h1 {
      font-size: 20px;
      color: #333;
      margin-bottom: 8px;
    }
    .url {
      color: #667eea;
      font-size: 18px;
      font-weight: 600;
      word-break: break-all;
      margin-bottom: 24px;
      background: #f0f2ff;
      padding: 8px 16px;
      border-radius: 8px;
    }
    #qrcode {
      display: inline-block;
      padding: 16px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.1);
      margin-bottom: 20px;
    }
    #qrcode img { border-radius: 4px; }
    .hint {
      color: #888;
      font-size: 13px;
      line-height: 1.6;
      margin-top: 8px;
    }
    .hint strong { color: #667eea; }
  </style>
</head>
<body>
  <div class="card">
    <h1>📱 扫码访问</h1>
    <div class="url">${url}</div>
    <div id="qrcode"></div>
    <div class="hint">
      ① 确保手机和电脑在<strong>同一个 WiFi</strong> 下<br>
      ② 打开手机<strong>相机</strong>或<strong>微信</strong>扫描二维码
    </div>
  </div>
  <script>
    new QRCode(document.getElementById("qrcode"), {
      text: "${url}",
      width: 220,
      height: 220,
      colorDark: "#333333",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.H
    });
  <\/script>
</body>
</html>`;
}

// ===== 启动 =====
const port = parseInt(process.argv[2]) || 3000;
const ip = getLocalIP();
const url = `http://${ip}:${port}`;

// 生成 HTML 文件并打开
const htmlContent = generateQRHtml(url);
const htmlPath = path.join(__dirname, '_qr-code.html');
fs.writeFileSync(htmlPath, htmlContent, 'utf-8');

console.log('');
console.log('╔══════════════════════════════════════════════╗');
console.log('║         📱 二维码已生成                       ║');
console.log('╠══════════════════════════════════════════════╣');
console.log(`║  访问地址:                                    ║`);
console.log(`║  ${url.padEnd(41)}║`);
console.log('║                                              ║');
console.log('║  ✅ 已自动打开二维码页面                       ║');
console.log('║  ⚠️  请先确保服务已在运行                      ║');
console.log('║  💡 也可查看同目录下 _qr-code.html             ║');
console.log('╚══════════════════════════════════════════════╝');
console.log('');

// 用默认浏览器打开
const { exec } = require('child_process');
exec(`start "" "${htmlPath}"`);

console.log('按 Ctrl+C 退出');
