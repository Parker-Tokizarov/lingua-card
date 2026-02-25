@echo off
chcp 65001 >nul
echo ============================================================
echo   ЗАГРУЗКА LINGUACARD НА GITHUB
echo ============================================================
echo.

REM Проверка установленного Git
where git >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ОШИБКА] Git не установлен!
    echo Установите Git с https://git-scm.com/download/win
    pause
    exit /b 1
)

echo [OK] Git найден
echo.

REM Проверка инициализации Git
if not exist ".git" (
    echo Инициализация Git репозитория...
    git init
    echo [OK] Git инициализирован
) else (
    echo [OK] Git уже инициализирован
)
echo.

REM Добавление файлов
echo Добавление файлов...
git add .
echo [OK] Файлы добавлены
echo.

REM Коммит
echo Создание коммита...
git commit -m "Update: LinguaCard App"
echo [OK] Коммит создан
echo.

REM Проверка удалённого репозитория
git remote get-url origin >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ============================================================
    echo   НАСТРОЙКА УДАЛЁННОГО РЕПОЗИТОРИЯ
    echo ============================================================
    echo.
    echo Введите URL вашего репозитория GitHub:
    echo Пример: https://github.com/YOUR_USERNAME/lingua-card.git
    echo.
    set /p REPO_URL=URL репозитория: 
    git remote add origin %REPO_URL%
    echo [OK] Удалённый репозиторий добавлен
) else (
    echo [OK] Удалённый репозиторий уже настроен
)
echo.

REM Переименование ветки
git branch -M main >nul 2>nul
echo [OK] Ветка переименована в main
echo.

REM Отправка на GitHub
echo ============================================================
echo   ОТПРАВКА НА GITHUB
echo ============================================================
echo.
echo Отправка файлов на GitHub...
git push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ============================================================
    echo   [OK] ЗАГРУЗКА УСПЕШНО ЗАВЕРШЕНА!
    echo ============================================================
    echo.
    echo Следующие шаги:
    echo 1. Откройте https://vercel.com/new
    echo 2. Импортируйте проект из GitHub
    echo 3. Настройте Root Directory: frontend
    echo 4. Добавьте переменную окружения VITE_API_URL
    echo 5. Нажмите Deploy
    echo.
    echo Для бэкенда:
    echo 1. Откройте https://railway.app
    echo 2. Deploy from GitHub repo
    echo 3. Выберите директорию: backend
    echo 4. Добавьте переменные окружения
    echo.
) else (
    echo.
    echo ============================================================
    echo   [ОШИБКА] ЗАГРУЗКА НЕ УДАЛАСЬ!
    echo ============================================================
    echo.
    echo Возможные причины:
    echo - Неверный URL репозитория
    echo - Нет доступа к репозиторию
    echo - Проблемы с интернетом
    echo.
)

pause
