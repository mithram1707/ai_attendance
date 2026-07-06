@echo off
echo Starting AI Attendance System...

start cmd /k "cd /d C:\Users\Welcome\OneDrive\Documents\AI-Attendance\server && python app.py"

timeout /t 3 /nobreak

start cmd /k "cd /d C:\Users\Welcome\OneDrive\Documents\AI-Attendance\client && npm start"

echo Both server and client are starting...
