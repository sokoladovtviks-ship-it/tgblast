#!/bin/bash
# TGBlast — Telegram Outreach Tool
# Launch script for Linux/macOS

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "  ████████╗ ██████╗ ██████╗ ██╗      █████╗ ███████╗████████╗"
echo "     ██╔══╝██╔════╝ ██╔══██╗██║     ██╔══██╗██╔════╝╚══██╔══╝"
echo "     ██║   ██║  ███╗██████╔╝██║     ███████║███████╗   ██║   "
echo "     ██║   ██║   ██║██╔══██╗██║     ██╔══██║╚════██║   ██║   "
echo "     ██║   ╚██████╔╝██████╔╝███████╗██║  ██║███████║   ██║   "
echo "     ╚═╝    ╚═════╝ ╚═════╝ ╚══════╝╚═╝  ╚═╝╚══════╝   ╚═╝  "
echo ""
echo "  Telegram Outreach + AI Dialogue Tool v1.0"
echo "  ─────────────────────────────────────────"
echo ""

# Check Python
if ! command -v python3 &>/dev/null; then
    echo "[ERROR] Python3 не найден. Установите Python 3.10+"
    exit 1
fi

# Create logs dir
mkdir -p logs

# Check and install dependencies
echo "[1/3] Проверка зависимостей..."
python3 -c "import telethon" 2>/dev/null || {
    echo "[1/3] Установка зависимостей (первый запуск)..."
    pip3 install -r backend/requirements.txt -q
}
echo "[1/3] Зависимости OK"

# Start backend
echo "[2/3] Запуск бэкенда..."
python3 backend/run.py > logs/backend.log 2>&1 &
BACKEND_PID=$!
echo "      PID: $BACKEND_PID"

# Wait for backend
sleep 3
for i in {1..10}; do
    if curl -s http://localhost:8765/health >/dev/null 2>&1; then
        break
    fi
    sleep 1
done
echo "[2/3] Бэкенд запущен на порту 8765"

# Open browser
echo "[3/3] Открытие интерфейса..."
if command -v xdg-open &>/dev/null; then
    xdg-open "http://localhost:8765/app" &
elif command -v open &>/dev/null; then
    open "http://localhost:8765/app" &
else
    echo "      Откройте в браузере: http://localhost:8765/app"
fi

echo ""
echo "  TGBlast запущен! Для остановки нажмите Ctrl+C"
echo ""

# Trap Ctrl+C
trap "echo 'Остановка TGBlast...'; kill $BACKEND_PID 2>/dev/null; exit 0" INT TERM

# Keep running
wait $BACKEND_PID
