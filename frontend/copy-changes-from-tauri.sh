#!/bin/bash
# Script para copiar todos los cambios del frontend de tauri_develop a main
# SIN incluir archivos de Tauri

cd C:\pos\POS_SAAS_FRONTEND\frontend

echo "==========================================
🔄 Copiando archivos del frontend sin Tauri
=========================================="

# ========== ARCHIVOS NUEVOS ==========
echo ""
echo "📄 Copiando ARCHIVOS NUEVOS..."

git show tauri_develop:frontend/src/utils/errorHandler.ts > src/utils/errorHandler.ts
echo "✓ src/utils/errorHandler.ts"

git show tauri_develop:frontend/src/pages/Users.tsx > src/pages/Users.tsx
echo "✓ src/pages/Users.tsx"

git show tauri_develop:frontend/src/components/BackupModal.tsx > src/components/BackupModal.tsx
echo "✓ src/components/BackupModal.tsx"

# ========== ARCHIVOS MODIFICADOS - PAGES ==========
echo ""
echo "📝 Copiando PÁGINAS MODIFICADAS..."

git show tauri_develop:frontend/src/pages/Customers.tsx > src/pages/Customers.tsx
echo "✓ src/pages/Customers.tsx"

git show tauri_develop:frontend/src/pages/Categories.tsx > src/pages/Categories.tsx
echo "✓ src/pages/Categories.tsx"

git show tauri_develop:frontend/src/pages/Suppliers.tsx > src/pages/Suppliers.tsx
echo "✓ src/pages/Suppliers.tsx"

git show tauri_develop:frontend/src/pages/Expenses.tsx > src/pages/Expenses.tsx
echo "✓ src/pages/Expenses.tsx"

git show tauri_develop:frontend/src/pages/AdminProducts.tsx > src/pages/AdminProducts.tsx
echo "✓ src/pages/AdminProducts.tsx"

git show tauri_develop:frontend/src/pages/Backup.tsx > src/pages/Backup.tsx
echo "✓ src/pages/Backup.tsx"

git show tauri_develop:frontend/src/pages/Dashboard.tsx > src/pages/Dashboard.tsx
echo "✓ src/pages/Dashboard.tsx"

git show tauri_develop:frontend/src/pages/Payments.tsx > src/pages/Payments.tsx
echo "✓ src/pages/Payments.tsx"

git show tauri_develop:frontend/src/pages/Login.tsx > src/pages/Login.tsx
echo "✓ src/pages/Login.tsx"

git show tauri_develop:frontend/src/pages/POS.tsx > src/pages/POS.tsx
echo "✓ src/pages/POS.tsx"

git show tauri_develop:frontend/src/pages/SalesHistory.tsx > src/pages/SalesHistory.tsx
echo "✓ src/pages/SalesHistory.tsx"

git show tauri_develop:frontend/src/pages/Purchases.tsx > src/pages/Purchases.tsx
echo "✓ src/pages/Purchases.tsx"

git show tauri_develop:frontend/src/pages/AdvancedReports.tsx > src/pages/AdvancedReports.tsx
echo "✓ src/pages/AdvancedReports.tsx"

git show tauri_develop:frontend/src/pages/CashDrawer.tsx > src/pages/CashDrawer.tsx
echo "✓ src/pages/CashDrawer.tsx"

git show tauri_develop:frontend/src/pages/Notifications.tsx > src/pages/Notifications.tsx
echo "✓ src/pages/Notifications.tsx"

git show tauri_develop:frontend/src/pages/TicketConfig.tsx > src/pages/TicketConfig.tsx
echo "✓ src/pages/TicketConfig.tsx"

# ========== ARCHIVOS MODIFICADOS - COMPONENTES ==========
echo ""
echo "🧩 Copiando COMPONENTES MODIFICADOS..."

git show tauri_develop:frontend/src/components/CustomerSearchSelect.tsx > src/components/CustomerSearchSelect.tsx
echo "✓ src/components/CustomerSearchSelect.tsx"

git show tauri_develop:frontend/src/components/CustomerSelector.tsx > src/components/CustomerSelector.tsx
echo "✓ src/components/CustomerSelector.tsx"

git show tauri_develop:frontend/src/components/NotificationBell.tsx > src/components/NotificationBell.tsx
echo "✓ src/components/NotificationBell.tsx"

git show tauri_develop:frontend/src/components/RequireOpenDrawer.tsx > src/components/RequireOpenDrawer.tsx
echo "✓ src/components/RequireOpenDrawer.tsx"

git show tauri_develop:frontend/src/components/TicketPreview.tsx > src/components/TicketPreview.tsx
echo "✓ src/components/TicketPreview.tsx"

# ========== ARCHIVOS MODIFICADOS - CONTEXTOS ==========
echo ""
echo "📦 Copiando CONTEXTOS MODIFICADOS..."

git show tauri_develop:frontend/src/contexts/AuthContext.tsx > src/contexts/AuthContext.tsx
echo "✓ src/contexts/AuthContext.tsx"

git show tauri_develop:frontend/src/contexts/CartContext.tsx > src/contexts/CartContext.tsx
echo "✓ src/contexts/CartContext.tsx"

# ========== ARCHIVOS MODIFICADOS - SERVICIOS ==========
echo ""
echo "⚙️  Copiando SERVICIOS MODIFICADOS..."

git show tauri_develop:frontend/src/services/api.ts > src/services/api.ts
echo "✓ src/services/api.ts"

git show tauri_develop:frontend/src/services/printService.ts > src/services/printService.ts
echo "✓ src/services/printService.ts"

# ========== ARCHIVOS MODIFICADOS - CONFIG ==========
echo ""
echo "⚙️  Copiando ARCHIVOS DE CONFIG..."

git show tauri_develop:frontend/src/App.tsx > src/App.tsx
echo "✓ src/App.tsx"

git show tauri_develop:frontend/src/index.css > src/index.css
echo "✓ src/index.css"

git show tauri_develop:frontend/index.html > index.html
echo "✓ index.html"

# ========== ARCHIVOS MODIFICADOS - UTILS ==========
echo ""
echo "🛠️  Copiando UTILS MODIFICADOS..."

git show tauri_develop:frontend/src/utils/testPrinter.ts > src/utils/testPrinter.ts
echo "✓ src/utils/testPrinter.ts"

echo ""
echo "=========================================="
echo "✅ ¡COMPLETADO!"
echo "=========================================="
echo ""
echo "Ahora ejecuta:"
echo "  git add ."
echo "  git commit -m \"refactor: apply error handler across frontend\""
echo "  git push origin feature/error-handler-users-web"
echo ""
