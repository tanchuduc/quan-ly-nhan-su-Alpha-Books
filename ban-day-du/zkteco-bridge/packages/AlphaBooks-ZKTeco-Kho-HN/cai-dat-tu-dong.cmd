@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ============================================================
echo   ALPHA BOOKS - CAI DAT DONG BO CHAM CONG KHO HN
echo ============================================================
echo.
echo [1/2] Dang cai dat lich tu dong chay an hang ngay...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-task.ps1"
if errorlevel 1 (
    echo.
    echo [LOI] Khong cai duoc Task Scheduler. Hay thu chuot phai chon "Run as administrator".
    pause
    exit /b 1
)

echo.
echo [2/2] Dang keo bu toan bo du lieu tu dau thang 12 toi gio...
if exist "%~dp0last_sync.json" del /f /q "%~dp0last_sync.json"
"%~dp0AlphaBooks-ZKTeco-Bridge.exe" --once
if errorlevel 1 (
    echo.
    echo [LOI] Ket noi may cham cong that bai. Kiem tra lai mang LAN hoac IP trong config.json!
    pause
    exit /b 1
)

echo.
echo ============================================================
echo   HOAN TAT! Tu nay may se tu dong dong bo an theo lich.
echo   Xem nhat ky chi tiet tai file: zk_bridge.log
echo ============================================================
pause
