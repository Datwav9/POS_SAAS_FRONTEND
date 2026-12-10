#!/bin/bash

echo "🧪 Testing Printer Module API"
echo "=============================="

# Test 1: GET all printers (should be empty initially)
echo -e "\n1️⃣ GET /api/printers"
curl -s http://localhost:3000/api/printers | jq '.'

# Test 2: POST a new printer
echo -e "\n2️⃣ POST /api/printers"
curl -s -X POST http://localhost:3000/api/printers \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Canon LBP6000",
    "deviceName": "Canon_LBP6000",
    "paperSize": "80mm",
    "description": "Impresora Principal"
  }' | jq '.'

# Test 3: GET default printer (should be null)
echo -e "\n3️⃣ GET /api/printers/default"
curl -s http://localhost:3000/api/printers/default | jq '.'

# Test 4: GET all printers again (should have one)
echo -e "\n4️⃣ GET /api/printers (after POST)"
PRINTERS=$(curl -s http://localhost:3000/api/printers | jq -r '.[] | .id')
echo "Printers: $PRINTERS"

# Test 5: Set first printer as default
if [ ! -z "$PRINTERS" ]; then
  PRINTER_ID=$(echo "$PRINTERS" | head -1)
  echo -e "\n5️⃣ PUT /api/printers/{id}/set-default"
  curl -s -X PUT "http://localhost:3000/api/printers/$PRINTER_ID/set-default" | jq '.'
fi

echo -e "\n✅ Tests completed"
