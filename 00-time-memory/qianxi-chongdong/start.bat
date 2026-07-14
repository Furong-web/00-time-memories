@echo off
chcp 65001 >nul
title 千禧·虫洞 - 启动器
cd /d "%~dp0"

:: 检查依赖，不存在则安装
if not exist "node_modules" (
    echo [1/3] 正在安装依赖（首次较慢，请耐心等待）...
    echo.
    call npm install
    if errorlevel 1 (
        echo.
        echo ❌ 依赖安装失败，请检查网络后重试
        pause
        exit /b 1
    )
    echo.
    echo ✅ 依赖安装完成
    echo.
) else (
    echo [1/3] 依赖已存在
    echo.
)

:: 检查 3000 端口是否已被占用
set "PORT_BUSY=0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING"') do (
    set "PORT_BUSY=1"
)
if "%PORT_BUSY%"=="1" (
    echo [2/3] 服务器已在运行（端口 3000 已被占用）
    echo.
    goto :open
)

:: 后台启动服务器
echo [2/3] 正在启动开发服务器（这可能需要 5-15 秒）...
echo.

:: 清理旧日志
if exist "server.log" del /f /q "server.log" >nul 2>&1

:: 在新窗口后台启动 npm run dev，日志写入 server.log
start "千禧·虫洞·服务器" /min cmd /c "npm run dev > server.log 2>&1"

:: 轮询等待端口就绪（最多等 90 秒）
echo [3/3] 等待服务器就绪...
set "ready=0"
for /l %%i in (1,1,90) do (
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING"') do (
        set "ready=1"
    )
    if "!ready!"=="1" goto :ready_ok
    if %%i==15 echo 还在启动中，请耐心等待...
    if %%i==30 echo 还在启动中，请耐心等待...
    if %%i==60 echo 启动较慢，可能需要检查环境...
    timeout /t 1 /nobreak >nul
)

:timeout_fail
echo.
echo ❌ 服务器启动超时（90秒）
echo 请查看 server.log 排查错误，或直接双击 npm_run_dev.bat 手动启动
echo.
pause
exit /b 1

:ready_ok
echo.
echo ✅ 服务器已就绪
echo.

:open
echo 正在打开浏览器...
start "" "http://localhost:3000"

echo.
echo ==========================================
echo  ✅ 千禧·虫洞 已启动
echo  🌐 访问地址: http://localhost:3000
echo  📝 服务器日志: server.log
echo  ⏹️  关闭服务器: 任务管理器结束 node.exe
echo ==========================================
echo.
echo 本窗口可以关闭，服务器会在后台继续运行。
timeout /t 5 /nobreak >nul
exit
