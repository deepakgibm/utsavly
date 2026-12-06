@echo off
setlocal
cd /d "%~dp0.."
node scripts\utsavly-ctl.mjs ngrok
if errorlevel 1 exit /b %errorlevel%
