@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
title 牵系·重动 - 启动器
cd /d "%~dp0"

:: 检查依赖，不存在则安装
if not exist "node_modules" (
    echo [1/2] 正在安装依赖（首次较慢，请耐心等待）...
    echo.
    call npm install
    if errorlevel 1 (
        echo.
        echo ❌ 安装失败，请检查网络后重试
        pause
        exit /b 1
    )
    echo.
    echo ✅ 依赖安装完成
    echo.
)

:: 检查 3000 端口是否已在运行
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }" >nul 2>&1
if "!errorlevel!"=="0" (
    echo 服务器已在后台运行，跳过启动
    goto :open
)

:: 后台隐藏启动服务器（直接在项目目录运行 npm run dev）
echo [2/2] 后台启动开发服务器（隐藏运行，关窗口也不会停）...
powershell -NoProfile -Command "Start-Process -FilePath 'cmd.exe' -ArgumentList '/c npm run dev > server.log 2>&1' -WorkingDirectory '%~dp0' -WindowStyle Hidden"

:: 轮询等待端口就绪（最多等 60 秒）
echo 等待服务器就绪...
set "ready=0"
for /l %%i in (1,1,60) do (
    powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }" >nul 2>&1
    if "!errorlevel!"=="0" (
        set "ready=1"
        goto :open
    )
    timeout /t 1 /nobreak >nul
)

if "!ready!"=="0" (
    echo.
    echo ⚠️ 服务器启动超时，请查看 server.log
    timeout /t 3 /nobreak >nul
    exit /b 1
)

:open
echo 正在打开浏览器...
start http://localhost:3000
echo ✅ 服务器已就绪，本窗口将自动关闭
timeout /t 2 /nobreak >nul
exit
