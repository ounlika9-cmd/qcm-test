@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ======================================================
echo   កំពុងបើកកម្មវិធី QCM វិញ្ញាសារតាមជំនាញ...
echo   បើកកម្មវិធីលើ Browser: http://localhost:3001
echo   គណនីអេតមីនលំនាំដើម: admin / admin123
echo ======================================================
start "" http://localhost:3001
node server/index.js
pause
