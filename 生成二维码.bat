@echo off
chcp 65001 >nul
echo 📱 正在生成二维码...
cd /d "%~dp0"
node qr.js
pause
