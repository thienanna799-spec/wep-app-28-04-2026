@echo off
title GEP Auto Startup
echo ============================================
echo   GEP System - Auto Startup Script
echo ============================================
echo.

:: Step 1: Start Docker Desktop if not running
echo [1/4] Checking Docker Desktop...
tasklist /FI "IMAGENAME eq Docker Desktop.exe" 2>NUL | find /I "Docker Desktop.exe" >NUL
if %ERRORLEVEL% NEQ 0 (
    echo       Starting Docker Desktop...
    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
) else (
    echo       Docker Desktop is already running.
)

:: Step 2: Wait for Docker daemon to be ready
echo [2/4] Waiting for Docker daemon to be ready...
:wait_docker
docker info >NUL 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo       Docker daemon not ready yet, waiting 5 seconds...
    timeout /t 5 /nobreak >NUL
    goto wait_docker
)
echo       Docker daemon is ready!

:: Step 3: Start MySQL container
echo [3/4] Starting MySQL container...
cd /d "c:\Users\bachs\Downloads\weP-APP-main\weP-APP-main"
docker-compose up -d
echo       MySQL container started!

:: Wait for MySQL to be healthy
echo       Waiting for MySQL to be healthy...
:wait_mysql
docker inspect --format="{{.State.Health.Status}}" bocchongsoc_db 2>NUL | find "healthy" >NUL
if %ERRORLEVEL% NEQ 0 (
    timeout /t 3 /nobreak >NUL
    goto wait_mysql
)
echo       MySQL is healthy!

:: Step 4: Start the app (frontend port 3000 + backend port 5000)
echo [4/4] Starting GEP app (port 3000 + 5000)...
cd /d "c:\Users\bachs\Downloads\weP-APP-main\weP-APP-main"
start "GEP Dev Server" cmd /k "npm run dev"

echo.
echo ============================================
echo   All services started successfully!
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:5000
echo   Domain:   https://gepoder.click
echo ============================================
echo.
echo You can close this window now.
pause
