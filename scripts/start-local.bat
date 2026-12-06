@echo off
setlocal
cd /d "%~dp0.."
node scripts\utsavly-ctl.mjs start
if errorlevel 1 exit /b %errorlevel%
