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

# Start tunnel
Start-Process -FilePath $exe `
    -ArgumentList "tunnel","--url","http://localhost:3000","--http-host-header","localhost","--protocol","http2","--logfile",$log `
    -WindowStyle Hidden

Write-Host "Tunnel starting, waiting for URL..." -ForegroundColor Cyan
Start-Sleep -Seconds 8

# Extract URL from log
$url = $null
for ($i = 0; $i -lt 10; $i++) {
    if (Test-Path $log) {
        $content = Get-Content -Path $log -Encoding utf8
        foreach ($l in $content) {
            if ($l -match 'trycloudflare\.com') {
                $found = [regex]::Match($l, 'https://[a-z0-9-]+\.trycloudflare\.com')
                if ($found.Success) {
                    $url = $found.Value
                    break
                }
            }
        }
    }
    if ($url) { break }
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
