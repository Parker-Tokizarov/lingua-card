@echo off
chcp 65001 >nul
echo ==========================================
echo    LinguaCard - Быстрый запуск
echo ==========================================
echo.

cd /d %~dp0

echo [1/3] Проверка backend зависимостей...
if not exist "backend\node_modules" (
    echo Установка зависимостей backend...
    cd backend
    call npm install
    cd ..
) else (
    echo Зависимости уже установлены
)

echo.
echo [2/3] Проверка frontend зависимостей...
if not exist "frontend\node_modules" (
    echo Установка зависимостей frontend...
    cd frontend
    call npm install
    cd ..
) else (
    echo Зависимости уже установлены
)

echo.
echo [3/3] Проверка bot зависимостей...
if not exist "bot\node_modules" (
    echo Установка зависимостей bot...
    cd bot
    call npm install
    cd ..
) else (
    echo Зависимости уже установлены
)

echo.
echo ==========================================
echo    Все зависимости установлены!
echo ==========================================
echo.
echo Теперь запустите start.bat для запуска приложения
echo.
pause
