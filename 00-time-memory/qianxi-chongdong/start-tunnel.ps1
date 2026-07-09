# cloudflared tunnel startup script
$ErrorActionPreference = "Stop"
$exe = Join-Path $PSScriptRoot "cloudflared.exe"
$log = Join-Path $PSScriptRoot "cloudflared.log"

if (-not (Test-Path $exe)) {
    Write-Host "cloudflared.exe not found, please download it first" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Stop existing instances
Get-Process -Name cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force

# 清空旧日志，避免脚本读到上一次隧道的旧域名（旧进程已被上面杀掉，旧域名已失效）
Remove-Item $log -Force -ErrorAction SilentlyContinue

# Start tunnel
Start-Process -FilePath $exe `
    -ArgumentList "tunnel","--url","http://localhost:3000","--http-host-header","localhost","--protocol","http2","--logfile",$log `
    -WindowStyle Hidden

Write-Host "Tunnel starting, waiting for URL..." -ForegroundColor Cyan
Start-Sleep -Seconds 8

# Extract URL from log (取最新生成的域名，而非最旧的一条)
$url = $null
for ($i = 0; $i -lt 10; $i++) {
    if (Test-Path $log) {
        $matches = Select-String -Path $log -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -Encoding utf8 -ErrorAction SilentlyContinue
        if ($matches) {
            $url = $matches[-1].Matches[0].Value   # 最后一条 = 本次新建的隧道
            break
        }
    }
    Start-Sleep -Seconds 2
}

if ($url) {
    Write-Host ""
    Write-Host "Public URL (open on your phone):" -ForegroundColor Green
    Write-Host "   $url" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "To stop tunnel: run Stop-Process -Name cloudflared -Force,"
    Write-Host "or end cloudflared.exe in Task Manager."
    Write-Host ""
} else {
    Write-Host "Failed to read URL from log, check $log" -ForegroundColor Red
}

Read-Host "Press Enter to close this window"
