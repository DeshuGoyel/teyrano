# TEYRANO - Complete Development Environment Launcher
Write-Host "==========================================================" -ForegroundColor Yellow
Write-Host "  TEYRANO - Cross-Border Home Buying Platform (dev launcher)  " -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Yellow

Write-Host "`n[1/2] Starting Backend API Server on http://localhost:8000..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; `$env:PYTHONPATH = '$PSScriptRoot\backend'; .\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

Write-Host "[2/2] Starting Frontend Vite Server on http://localhost:3000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; npm run dev"

Write-Host "`nAll services launched in separate windows!" -ForegroundColor Yellow
Write-Host "-> Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "-> Backend Docs: http://localhost:8000/docs`n" -ForegroundColor White
