@echo off
REM Restart game server with verbose logging

echo ========================================
echo Restarting Game Server
echo ========================================
echo.

REM Kill any existing node processes running the server
echo Stopping existing server processes...
echo Killing node processes on port 9001...

REM Find and kill the process using port 9001
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :9001 ^| findstr LISTENING') do (
    echo Killing PID %%a
    taskkill /F /PID %%a 2>nul
)

REM Give it a moment to clean up
timeout /t 2 /nobreak >nul

echo.
echo Starting fresh server on port 9001...
echo Press Ctrl+C to stop the server
echo ========================================
echo.

REM Start the server with verbose output
node dist/cli/server.js

echo.
echo Server stopped.
