@echo off
echo ==========================================
echo Starting SmartFAQ AI Chatbot Application...
echo ==========================================

echo Starting Backend Server on port 8000...
start cmd /k "cd backend && venv\Scripts\activate && python -m uvicorn main:app --reload --port 8000"

echo Starting Frontend Dev Server...
start cmd /k "cd frontend && npm run dev"

echo Both servers are starting up. Please wait a few seconds and then visit http://localhost:5173/ in your browser.
echo ==========================================
pause
