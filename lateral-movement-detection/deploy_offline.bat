@echo off
echo ======================================================================
echo   AEGIS LATERAL MOVEMENT DETECTION - OFFLINE TARGET DEPLOYMENT
echo ======================================================================
echo.

if not exist "lateralmovement_detection.tar" (
    echo [ERROR] 'lateralmovement_detection.tar' was not found in this folder!
    echo Please make sure the .tar file is in the same folder as this script.
    pause
    exit /b 1
)

echo [1/3] Verifying Docker daemon status...
docker info >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Docker is not running on this machine!
    echo Please start Docker Desktop first and try again.
    pause
    exit /b 1
)

echo [2/3] Loading offline images from 'lateralmovement_detection.tar'...
docker load -i lateralmovement_detection.tar
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to load images from archive!
    pause
    exit /b 1
)

echo.
echo [3/3] Starting containers...
docker compose up -d
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to launch containers via docker compose.
    echo Trying fallback docker run...
    docker network create aegis_net >nul 2>&1
    docker run -d --name aegis_backend --network aegis_net -p 8080:8080 -p 4455:4455 aegis-backend:latest
    docker run -d --name aegis_frontend --network aegis_net -p 5173:80 aegis-frontend:latest
)

echo.
echo ======================================================================
echo [SUCCESS] System is deployed and running!
echo ======================================================================
echo.
echo  Cyberpunk Command Center: http://localhost:5173
echo  FastAPI Swagger Docs:     http://localhost:8080/docs
echo  Honeypot Decoy Port:      Port 4455
echo.
echo To stop containers later, simply run: docker compose down
echo.
pause
