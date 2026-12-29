@echo off
cd /d "%~dp0stats"
if not exist node_modules call npm.cmd ci --ignore-scripts
if errorlevel 1 (pause & exit /b 1)
node local.mjs
pause
