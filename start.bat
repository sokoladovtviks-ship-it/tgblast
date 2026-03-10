@echo off
title TGBlast — Telegram Outreach Tool
chcp 65001 >nul

echo.
echo  ████████╗ ██████╗ ██████╗ ██╗      █████╗ ███████╗████████╗
echo     ██╔══╝██╔════╝ ██╔══██╗██║     ██╔══██╗██╔════╝╚══██╔══╝
echo     ██║   ██║  ███╗██████╔╝██║     ███████║███████╗   ██║
echo     ██║   ██║   ██║██╔══██╗██║     ██╔══██║╚════██║   ██║
echo     ██║   ╚██████╔╝██████╔╝███████╗██║  ██║███████║   ██║
echo     ╚═╝    ╚═════╝ ╚═════╝ ╚══════╝╚═╝  ╚═╝╚══════╝   ╚═╝
echo.
echo  Telegram Outreach + AI Dialogue Tool v1.0
echo  ─────────────────────────────────────────
echo.

:: Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python не найден. Установите Python 3.10+ с python.org
    echo         При установке отметьте "Add Python to PATH"
    pause
    exit /b 1
)

:: Check pip packages
echo [1/3] Проверка зависимостей...
pip show telethon >nul 2>&1
if errorlevel 1 (
    echo [1/3] Установка зависимостей (первый запуск, ~1 мин)...
    pip install -r backend\requirements.txt --quiet
    if errorlevel 1 (
        echo [ERROR] Ошибка установки зависимостей. Проверьте интернет-соединение.
        pause
        exit /b 1
    )
)
echo [1/3] Зависимости OK

:: Start backend
echo [2/3] Запуск бэкенда...
start /B python backend\run.py > logs\backend.log 2>&1
timeout /t 3 /nobreak >nul

:: Check backend started
curl -s http://localhost:8765/health >nul 2>&1
if errorlevel 1 (
    timeout /t 3 /nobreak >nul
    curl -s http://localhost:8765/health >nul 2>&1
    if errorlevel 1 (
        echo [WARN] Бэкенд запускается медленно, продолжаем...
    )
)
echo [2/3] Бэкенд запущен на порту 8765

:: Open frontend in browser
echo [3/3] Открытие интерфейса...
start "" "http://localhost:8765/app"

echo.
echo  TGBlast запущен! Браузер откроется автоматически.
echo  Для остановки закройте это окно.
echo.

:: Keep window open and wait for exit
:loop
timeout /t 5 /nobreak >nul
curl -s http://localhost:8765/health >nul 2>&1
if errorlevel 1 (
    echo [WARN] Бэкенд остановился. Перезапуск...
    start /B python backend\run.py > logs\backend.log 2>&1
)
goto loop
