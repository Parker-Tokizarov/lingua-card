@echo off
chcp 65001 >nul
echo ========================================
echo   🚀 Деплой LinguaCard на Netlify
echo ========================================
echo.

REM Проверка Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js не найден! Установите с https://nodejs.org
    pause
    exit /b 1
)

echo ✅ Node.js найден
echo.

REM Проверка Netlify CLI
netlify --version >nul 2>&1
if errorlevel 1 (
    echo ⚡ Netlify CLI не найден. Устанавливаю...
    npm install -g netlify-cli
    if errorlevel 1 (
        echo ❌ Ошибка установки Netlify CLI
        pause
        exit /b 1
    )
)

echo ✅ Netlify CLI найден
echo.

REM Авторизация
echo 🔐 Авторизация в Netlify...
netlify login

REM Переход в папку frontend
cd frontend

REM Инициализация сайта
echo.
echo 🏗️  Инициализация сайта...
netlify init

REM Сборка
echo.
echo 🔨 Сборка проекта...
call npm run build
if errorlevel 1 (
    echo ❌ Ошибка сборки
    pause
    exit /b 1
)

echo ✅ Сборка завершена
echo.

REM Деплой
echo 🚀 Деплой на Netlify...
netlify deploy --prod

echo.
echo ========================================
echo   ✅ Деплой завершён!
echo ========================================
echo.
echo Откройте сайт в браузере и проверьте работу.
echo.

pause
