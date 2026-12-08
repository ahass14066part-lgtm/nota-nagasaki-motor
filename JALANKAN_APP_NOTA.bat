@echo off
title Aplikasi Nota & POS - Nagasaki Motor
cd /d "%~dp0"
echo ===================================================
echo   MENJALANKAN APLIKASI NOTA & POS NAGASAKI MOTOR
echo ===================================================
echo.
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
  start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app=http://localhost:3000 --window-size=1200,800
) else if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
  start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:3000 --window-size=1200,800
) else (
  start "" http://localhost:3000
)
node server.js
pause
