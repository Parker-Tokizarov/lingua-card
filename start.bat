@echo off
chcp 65001 >nul
echo ==========================================
echo    Запуск LinguaCard
echo ==========================================
echo.
echo Открываю 3 терминала для backend, frontend и bot...
echo.
echo Нажмите Ctrl+C в каждом терминале для остановки
echo ==========================================
echo.

cd /d %~dp0

REM Терминал 1 - Backend
start "LinguaCard - Backend" cmd /k "cd backend && echo Запуск backend... && npm run dev"

REM Ждём немного чтобы backend успел запуститься
timeout /t 3 /nobreak >nul

REM Терминал 2 - Frontend
start "LinguaCard - Frontend" cmd /k "cd frontend && echo Запуск frontend... && npm run dev"

REM Терминал 3 - Bot
start "LinguaCard - Bot" cmd /k "cd bot && echo Запуск bot... && npm run dev"

echo.
echo ==========================================
echo    Все сервисы запущены!
echo ==========================================
echo.
echo Backend:  http://localhost:3000
echo Frontend: http://localhost:5173
echo Bot:      Проверьте в Telegram
echo.
echo Для остановки закройте все 3 окна
echo ==========================================
