@echo off
setlocal
cd /d "%~dp0"
title Value Procurement V2 - LOCAL DEMO
where node >nul 2>&1 || (echo Node.js 22 LTS is required. & pause & exit /b 1)
where java >nul 2>&1 || (echo Java 21 is required. & pause & exit /b 1)
if not exist node_modules\.bin\firebase.cmd (
  call npm install --no-audit --no-fund
  if errorlevel 1 (pause & exit /b 1)
)
echo When the emulators are ready, open http://127.0.0.1:4000/auth to create a local demo account.
echo Then open http://127.0.0.1:5000/index.html#orders
call npm run demo
pause
