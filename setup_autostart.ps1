$psScript = "C:\Users\Pc\Desktop\project\backend\run_backend.ps1"

$action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-WindowStyle Hidden -NonInteractive -ExecutionPolicy Bypass -File `"$psScript`""

$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME

$settings = New-ScheduledTaskSettingsSet `
    -Hidden `
    -ExecutionTimeLimit ([TimeSpan]::Zero) `
    -StartWhenAvailable

$principal = New-ScheduledTaskPrincipal `
    -UserId $env:USERNAME `
    -LogonType Interactive `
    -RunLevel Limited

Register-ScheduledTask `
    -TaskName "VisionBackend" `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -Principal $principal `
    -Force

Write-Host "Task Scheduler'a kaydedildi: VisionBackend" -ForegroundColor Green
Write-Host "Bilgisayar acilinca backend otomatik baslar." -ForegroundColor Cyan
Write-Host "Simdi de baslatmak icin asagidaki komutu calistir:" -ForegroundColor Yellow
Write-Host "  Start-ScheduledTask 'VisionBackend'" -ForegroundColor White
