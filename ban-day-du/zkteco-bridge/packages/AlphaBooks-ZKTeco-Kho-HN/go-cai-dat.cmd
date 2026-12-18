@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "Unregister-ScheduledTask -TaskName 'AlphaBooks-ZKTeco-Kho-HN' -Confirm:$false -ErrorAction SilentlyContinue"
echo Da go lich tu dong AlphaBooks-ZKTeco-Kho-HN.
pause
