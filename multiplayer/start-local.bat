@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Necesitas instalar Node.js LTS desde nodejs.org
 pause
 exit /b 1
)
node server.cjs
pause
