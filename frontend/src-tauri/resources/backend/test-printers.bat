@echo off
chcp 65001 >nul 2>&1
echo.
echo 🧪 Testing Printer Module API
echo ==============================
echo.

echo 1️⃣  GET /api/printers
curl -s http://localhost:3000/api/printers
echo.
echo.

echo 2️⃣  POST /api/printers (Add new printer)
curl -s -X POST http://localhost:3000/api/printers ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Canon LBP6000\",\"deviceName\":\"Canon_LBP6000\",\"paperSize\":\"80mm\",\"description\":\"Impresora Principal\"}"
echo.
echo.

echo 3️⃣  GET /api/printers (after POST)
curl -s http://localhost:3000/api/printers
echo.
echo.

echo 4️⃣  GET /api/printers/default
curl -s http://localhost:3000/api/printers/default
echo.
echo.

echo ✅ Tests completed
pause
