@echo off
cd /d "%~dp0"
:: 双击本文件即可启动 cloudflared 临时隧道，无需手动敲命令
:: 窗口会保持打开以显示公网地址，关掉本窗口不会停止隧道（隧道在后台独立运行）
powershell -ExecutionPolicy Bypass -NoExit -File "%~dp0start-tunnel.ps1"
