$backendDir = "C:\Users\Pc\Desktop\project\backend"
$logFile    = "$backendDir\server.log"
$python     = "$backendDir\venv\Scripts\python.exe"

function Kill-Port8000 {
    $lines = netstat -ano | Select-String ":8000\s"
    foreach ($line in $lines) {
        $parts = ($line.ToString().Trim() -split '\s+')
        $p = $parts[-1]
        if ($p -match '^\d+$' -and [int]$p -ne 0) {
            Stop-Process -Id ([int]$p) -Force -ErrorAction SilentlyContinue
        }
    }
    if ($lines) { Start-Sleep -Seconds 1 }
}

while ($true) {
    Kill-Port8000

    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content -Path $logFile -Value "[$ts] Starting backend..." -Encoding UTF8

    Set-Location $backendDir
    & $python -m uvicorn main:app --host 0.0.0.0 --port 8000 2>&1 | Tee-Object -FilePath $logFile -Append

    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content -Path $logFile -Value "[$ts] Backend stopped. Restarting in 3s..." -Encoding UTF8
    Start-Sleep -Seconds 3
}
