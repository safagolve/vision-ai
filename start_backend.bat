@echo off
REM Start Backend
start /B cmd /c "cd /d C:\Users\Pc\Desktop\project\backend && venv\Scripts\activate && uvicorn main:app --host 0.0.0.0 --port 8000 > C:\Users\Pc\Desktop\project\backend\server.log 2>&1"

REM Wait 3 seconds then start Frontend
timeout /t 3 /nobreak > nul
start /B cmd /c "cd /d C:\Users\Pc\Desktop\project\frontend && npm run dev > C:\Users\Pc\Desktop\project\frontend\frontend.log 2>&1"
