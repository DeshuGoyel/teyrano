@echo off
title TEYRANO Backend (FastAPI)
echo Starting TEYRANO Backend API...
cd /d "%~dp0\backend"
set PYTHONPATH=%cd%
venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
pause
