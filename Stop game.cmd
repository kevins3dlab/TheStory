@echo off
cd /d "%~dp0"
node tools\play.js stop
timeout /t 4 >nul
