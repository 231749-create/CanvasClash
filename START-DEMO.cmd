@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto missing
where npm.cmd >nul 2>nul
if errorlevel 1 goto missing
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)"
if errorlevel 1 goto missing
echo Canvas Clash - Local blockchain demonstration
echo Installing the development packages for this folder...
call npm.cmd install --include=dev --no-audit --no-fund
if errorlevel 1 goto failed
call npm.cmd test
if errorlevel 1 goto failed
echo Open http://127.0.0.1:3000 in your browser once the server starts.
echo Press Ctrl+C to stop.
set "PORT=3000"
set "RENDER="
set "RPC_URL="
set "INK_ADDRESS="
set "GAME_ADDRESS="
node server.mjs
if errorlevel 1 goto failed
exit /b 0
:missing
echo Install Node.js 22 or newer from https://nodejs.org/ and reopen this file.
echo To skip setup, open CanvasClash.sol in Remix instead.
pause
exit /b 1
:failed
echo Check the first error above. No wallet is required for this test.
pause
exit /b 1
