@echo off
title Enginuity AI – Backend Server

echo ============================================
echo    Enginuity AI – FastAPI Backend
echo    http://localhost:8000
echo    Docs: http://localhost:8000/docs
echo ============================================
echo.

cd /d "%~dp0backend"

if not exist ".env" (
    echo [ERROR] .env file not found!
    echo Create it from .env.example and add your OPENAI_API_KEY
    pause
    exit /b 1
)

echo [INFO] Starting backend server...
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

pause
