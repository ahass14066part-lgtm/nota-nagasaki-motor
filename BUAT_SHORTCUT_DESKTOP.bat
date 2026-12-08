@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $desktop = [Environment]::GetFolderPath('Desktop'); $sc = $ws.CreateShortcut((Join-Path $desktop 'Nota Nagasaki Motor.lnk')); $sc.TargetPath = 'wscript.exe'; $sc.Arguments = '\"' + (Join-Path (Get-Location).Path 'BUKA_APP_NAGASAKI.vbs') + '\"'; $sc.WorkingDirectory = (Get-Location).Path; $sc.IconLocation = (Join-Path (Get-Location).Path 'public\app.ico'); $sc.Description = 'Aplikasi Nota & POS Nagasaki Motor'; $sc.Save(); Write-Host 'Shortcut berhasil dibuat di Desktop: Nota Nagasaki Motor.lnk'"
echo.
echo Selesai! Cek ikon "Nota Nagasaki Motor" di Desktop Anda.
pause
