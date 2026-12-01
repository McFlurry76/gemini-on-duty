@echo off
title Gemini on Duty
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo ============================================================
  echo   Node.js is not installed on this computer yet.
  echo ============================================================
  echo.
  echo Please download and install Node.js LTS first from:
  echo https://nodejs.org
  echo.
  echo After installing, close this window and run
  echo Start-Gemini-on-Duty.bat again.
  echo.
  pause
  exit /b 1
)

start "" "https://gemini.google.com"
node "%~dp0pc-bridge\server.mjs"
pause
