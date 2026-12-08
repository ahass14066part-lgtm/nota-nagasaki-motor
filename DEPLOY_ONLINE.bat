@echo off
title Deploy Online ke Vercel + Database Neon - Nagasaki Motor
cd /d "%~dp0"
echo =========================================================
echo   DEPLOY ONLINE APLIKASI NOTA + DATABASE (VERCEL + NEON)
echo =========================================================
echo.

echo Langkah 1: Cek login Vercel...
call vercel.cmd whoami
if errorlevel 1 (
  echo Silakan login ke akun Vercel Anda di browser yang terbuka...
  call vercel.cmd login
)

echo.
echo Langkah 2: Hubungkan project Vercel (nota-nagasaki-motor)...
if exist ".vercel\project.json" goto check_db
call vercel.cmd project add nota-nagasaki-motor
call vercel.cmd link --yes --project nota-nagasaki-motor
if errorlevel 1 (
  echo Gagal menghubungkan project Vercel. Pastikan sudah login Vercel.
  pause
  exit /b 1
)

:check_db
echo.
echo Langkah 3: Pastikan Database Neon Postgres terhubung ke project...
call vercel.cmd env ls | findstr /I "DATABASE_URL POSTGRES_URL" >nul
if not errorlevel 1 goto do_deploy

echo Menghubungkan database Neon (neon-celeste-brush)...
call vercel.cmd storage connect neon-celeste-brush --yes
call vercel.cmd env ls | findstr /I "DATABASE_URL POSTGRES_URL" >nul
if not errorlevel 1 goto do_deploy

echo Membuka pilihan integrasi Neon Postgres...
call vercel.cmd integration add neon

:do_deploy
echo.
echo Langkah 4: Deploy versi Production Online...
call vercel.cmd deploy --prod --yes

echo.
echo =========================================================
echo   SELESAI! Buka link Production URL di atas dari HP dan Laptop
echo   (Bisa diakses dari mana saja lewat internet 4G / WiFi)
echo =========================================================
pause
