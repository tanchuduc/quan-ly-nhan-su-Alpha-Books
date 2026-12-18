$ErrorActionPreference = "Stop"
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbs = Join-Path $dir "run-hidden.vbs"
$taskName = "AlphaBooks-ZKTeco-Kho-HN"

$times = @(
    "08:00", "08:10", "08:15", "08:30",
    "10:30", "12:30", "14:30",
    "16:30", "16:45", "17:00", "17:15"
)

$triggers = $times | ForEach-Object { New-ScheduledTaskTrigger -Daily -At $_ }
$action = New-ScheduledTaskAction -Execute "wscript.exe" -Argument "//B //Nologo `"$vbs`"" -WorkingDirectory $dir
$settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 5)

Register-ScheduledTask -TaskName $taskName -Trigger $triggers -Action $action -Settings $settings -Force | Out-Null
Write-Host "[OK] Da cai dat lich chay an hang ngay ($($times.Count) moc gio): $($times -join ', ')"
