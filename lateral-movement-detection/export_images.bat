@echo off
echo ======================================================================
echo   AEGIS LATERAL MOVEMENT DETECTION - DOCKER IMAGE BUILDER & EXPORTER
echo ======================================================================
echo.
echo [1/3] Verifying Docker daemon status...
docker info >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Docker is not running!
    echo Please start Docker Desktop first and try running this script again.
    pause
    exit /b 1
)

echo [2/3] Building Backend and Frontend Docker Images...
docker compose build
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Docker build failed! Check output above.
    pause
    exit /b 1
)

echo.
echo [3/3] Exporting images into 'lateralmovement_detection.tar'...
echo This will take 1-2 minutes depending on your disk speed. Please wait...
docker save -o lateralmovement_detection.tar aegis-backend:latest aegis-frontend:latest
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to export images!
    pause
    exit /b 1
)

echo.
echo ======================================================================
echo [SUCCESS] Package created successfully: lateralmovement_detection.tar
echo ======================================================================
echo.
echo What to do next:
echo 1. Copy 'lateralmovement_detection.tar' and 'docker-compose.yml' to your USB drive.
echo 2. Plug the USB into the target machine.
echo 3. Run: docker load -i lateralmovement_detection.tar
echo 4. Run: docker compose up -d
echo.
pause
