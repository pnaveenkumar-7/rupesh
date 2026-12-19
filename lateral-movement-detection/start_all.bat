@echo off
title Lateral Movement Threat Detection System
echo ======================================================================
echo    Starting Lateral Movement Detection System (FastAPI + React.js)
echo ======================================================================

echo.
echo [*] Launching FastAPI Backend on http://localhost:8080 ...
start "FastAPI Backend" cmd /k "cd backend && python -m uvicorn app.main:app --host 127.0.0.1 --port 8080 --reload"

timeout /t 3 /nobreak >nul

echo.
echo [*] Launching React Vite Dashboard on http://localhost:5173 ...
start "React Dashboard" cmd /k "cd frontend && npm run dev"

timeout /t 2 /nobreak >nul

echo.
echo ======================================================================
echo  [+] System is running!
echo  - Frontend Dashboard: http://localhost:5173
echo  - FastAPI Swagger API: http://localhost:8080/docs
echo.
echo  To start streaming live network telemetry for your viva/demo, run:
echo    python backend\simulate_traffic.py
echo ======================================================================
pause
