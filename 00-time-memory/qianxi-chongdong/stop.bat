@echo off
chcp 65001 >nul
title 牵系·重动 - 停止服务
echo 正在停止开发服务器...
powershell -NoProfile -Command "$p = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess; if ($p) { Stop-Process -Id $p -Force; Write-Host '✅ 服务器已停止' } else { Write-Host 'ℹ️ 服务器未在运行' }"
echo.
pause
