@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
node play-phone.mjs "%~1"
if errorlevel 1 pause
