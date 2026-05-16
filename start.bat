@echo off
TITLE Vision Project Launcher
echo ========================================
echo   Vision Study Assistant - Starting...
echo ========================================
echo.

:: Kill any existing instances on these ports to avoid conflicts
echo [0/2] Cleaning up old processes...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8000 " 2^>nul') do taskkill /PID %%a /F 2>nul
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173 " 2^>nul') do taskkill /PID %%a /F 2>nul
timeout /t 1 /nobreak >nul

:: Start Backend (using venv\Scripts\python.exe directly for reliability)
echo [1/2] Starting Backend (FastAPI on port 8000)...
start "Vision Backend" cmd /k "cd /d %~dp0backend && venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

:: Wait for backend to boot
timeout /t 3 /nobreak >nul

:: Start Frontend
echo [2/2] Starting Frontend (Vite on port 5173)...
start "Vision Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ========================================
echo   Both servers are starting!
echo   Backend  : http://localhost:8000
echo   Frontend : http://localhost:5173
echo ========================================
echo.
echo You can close this window. The two server
echo windows will keep running.
pause
