import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import {
  LogOut,
  Package,
  ShoppingCart,
  CreditCard,
  Banknote,
  Trash2,
  Plus,
  Minus,
  X,
  Settings,
  Search,
  Users,
  LayoutDashboard,
  User,
  Pencil
} from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";
import CustomerSelector from "../components/CustomerSelector";
import TicketPreview from "../components/TicketPreview";
import { PrinterSelector } from "../components/PrinterSelector";
import NotificationBell from "../components/NotificationBell";
import { useBarcodeScanner } from "../hooks/useBarcodeScanner";
import { printToSelectedPrinter } from "../services/printService";

interface Product {
  id: string;
  name: string;
  barcode: string;
  price: number;
  stock: number;
  categoryId: string;
  category?: {
    id: string;
    name: string;
    icon: string;
    color: string;
  };
}

interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

interface Customer {
  id: string;
  name: string;
  lastName: string;
  email: string;
  phone: string;
  creditLimit: number;
  currentCredit: number;
}

const POS = () => {
  const { user, logout } = useAuth();
  const {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    updatePrice,
    clearCart,
    getTotal,
  } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card" | "transfer" | "credit">("cash");
  const [cashAmount, setCashAmount] = useState<number | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showTicketPreview, setShowTicketPreview] = useState(false);
  const [lastSaleData, setLastSaleData] = useState<any>(null);
  const [showPrinterModal, setShowPrinterModal] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState<string>("");
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    loadAllProducts();
    loadCategories();
  }, []);

  // Búsqueda dinámica con debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (search.trim() === "") {
        // Si está vacío, mostrar todos los productos originales
        setFilteredProducts(products);
      } else {
        // Hacer búsqueda en backend
        searchProducts(search);
      }
    }, 300); // Esperar 300ms después de dejar de escribir

    return () => clearTimeout(timer);
  }, [search, products]);

  // Aplicar filtro de categoría
  useEffect(() => {
    if (search.trim() === "") {
      applyFilters(products);
    }
  }, [selectedCategory, products]);

  const loadAllProducts = async () => {
    try {
      const response = await api.get("/products");
      setProducts(response.data);
      setFilteredProducts(response.data);
    } catch (error) {
      toast.error("Error al cargar productos");
    }
  };

  const searchProducts = async (query: string) => {
    try {
      setIsSearching(true);
      const response = await api.get("/products", {
        params: { search: query }
      });
      applyFilters(response.data);
    } catch (error) {
      console.error("Error en búsqueda:", error);
      toast.error("Error en la búsqueda");
    } finally {
      setIsSearching(false);
    }
  };

  const applyFilters = (productsToFilter: Product[]) => {
    let filtered = productsToFilter;

    if (selectedCategory) {
      filtered = filtered.filter(p => p.categoryId === selectedCategory);
    }

    setFilteredProducts(filtered);
  };

  const handleBarcodeScan = useCallback(async (barcode: string) => {
    try {
      const response = await api.get(`/products/barcode/${barcode}`);
      const product = response.data;
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        stock: product.stock,
      });
      toast.success(`${product.name} agregado`);
      setSearch("");
    } catch (error) {
      toast.error("Producto no encontrado");
    }
  }, [addToCart]);

  useBarcodeScanner(handleBarcodeScan, { enabled: !showPaymentModal && !editingItemId });

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && search) {
      handleBarcodeScan(search.toUpperCase());
    }
  };

  const loadCategories = async () => {
    try {
      const response = await api.get("/categories?isActive=true");
      setCategories(response.data);
    } catch (error) {
      console.error("Error loading categories:", error);
    }
  };

  const grandTotal = getTotal(); // Este es el total CON IVA incluido
  const subtotal = grandTotal / 1.16; // Desglosamos el IVA
  const tax = grandTotal - subtotal; // IVA = Total - Subtotal

  const formatPrice = (price: number | string | undefined): string => {
    if (price === undefined || price === null) return '0.00';
    const num = typeof price === 'string' ? parseFloat(price) : price;
    return isNaN(num) ? '0.00' : num.toFixed(2);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(value);
  };

  const processPayment = async () => {
    if (paymentMethod === "credit" && !selectedCustomer) {
      toast.error("Seleccione un cliente para venta a crédito");
      return;
    }

    if (paymentMethod === "credit" && selectedCustomer) {
      const availableCredit = selectedCustomer.creditLimit - selectedCustomer.currentCredit;
      if (availableCredit < grandTotal) {
        toast.error(`Cliente excede límite de crédito. Disponible: ${formatCurrency(availableCredit)}`);
        return;
      }
    }

    if (
      paymentMethod === "cash" &&
      (cashAmount === null || cashAmount < grandTotal)
    ) {
      toast.error("El monto es insuficiente");
      return;
    }

    setIsProcessing(true);

    const saleData = {
      items: cart.map((item) => ({
        productId: item.id,
        productName: item.name,
        quantity: item.quantity,
        unitPrice: item.price,
        subtotal: (item.price / 1.16) * item.quantity,
        tax: (item.price - item.price / 1.16) * item.quantity,
        total: item.price * item.quantity,
      })),
      paymentMethod,
      customerId: selectedCustomer?.id || null,
      paymentDetails: {
        method: paymentMethod,
        ...(paymentMethod === "cash" && cashAmount !== null && {
          amount: cashAmount,
          change: cashAmount - grandTotal,
        }),
      },
      subtotal: Number(subtotal),
      tax: Number(tax),
      total: Number(grandTotal),
    };

    try {
      const response = await api.post("/sales", saleData);
      toast.success(`¡Venta completada! Ticket: ${response.data.ticketNumber}`);
      
      const ticketData = {
        ticketNumber: response.data.ticketNumber,
        date: new Date().toLocaleString(),
        customerName: selectedCustomer ? `${selectedCustomer.name} ${selectedCustomer.lastName || ''}` : 'Mostrador',
        items: cart.map((item) => ({
          name: item.name,
          quantity: Number(item.quantity),
          price: Number(item.price),
          total: Number(item.price * item.quantity),
        })),
        subtotal: Number(subtotal),
        tax: Number(tax),
        total: Number(grandTotal),
        paymentMethod: paymentMethod === 'cash' ? 'EFECTIVO' : 
                       paymentMethod === 'card' ? 'TARJETA' :
                       paymentMethod === 'transfer' ? 'TRANSFERENCIA' : 'CRÉDITO',
        cashReceived: paymentMethod === 'cash' && cashAmount !== null ? Number(cashAmount) : undefined,
        change: paymentMethod === 'cash' && cashAmount !== null ? Number(cashAmount - grandTotal) : undefined,
        seller: user?.fullName || 'N/A',
      };
      
      setLastSaleData(ticketData);
      setShowTicketPreview(true);
      
      clearCart();
      setShowPaymentModal(false);
      setCashAmount(null);
      setSelectedCustomer(null);
      loadAllProducts();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Error al procesar la venta");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePrintTicket = async (printer: any) => {
    if (!lastSaleData) return;

    const printHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Ticket ${lastSaleData.ticketNumber}</title>
        <style>
          * { margin: 0; padding: 0; }
          body {
            font-family: 'Courier New', monospace;
            font-size: 12px;
            line-height: 1.4;
            background: white;
            color: black;
            width: ${printer.paperSize === "80mm" ? "80mm" : printer.paperSize === "58mm" ? "58mm" : "210mm"};
            margin: 0 auto;
            padding: 2mm;
          }
          .header { text-align: center; margin-bottom: 2mm; }
          .header h1 { font-size: 14px; font-weight: bold; }
          .divider { text-align: center; margin: 2mm 0; letter-spacing: 1px; }
          .item {
            display: flex;
            justify-content: space-between;
            margin: 1mm 0;
            font-size: 11px;
          }
          .totals { margin-top: 3mm; border-top: 1px dashed #000; padding-top: 2mm; }
          .total-row {
            display: flex;
            justify-content: space-between;
            font-size: 11px;
            margin: 1mm 0;
          }
          .grand-total {
            font-weight: bold;
            font-size: 13px;
            border-top: 1px solid #000;
            padding-top: 2mm;
            margin-top: 2mm;
          }
          .footer { text-align: center; font-size: 10px; margin-top: 3mm; }
          @media print {
            body { margin: 0; padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>================================</h1>
          <h1>TIENDA POS SYSTEM</h1>
          <h1>================================</h1>
          <p>Ticket: ${lastSaleData.ticketNumber}</p>
          <p>Fecha: ${lastSaleData.date}</p>
          <p>Cajero: ${lastSaleData.seller}</p>
        </div>

        ${lastSaleData.customerName && lastSaleData.customerName !== 'Mostrador' ? `
        <div class="divider">Cliente: ${lastSaleData.customerName}</div>
        ` : ''}

        <div class="divider">================================</div>
        
        ${lastSaleData.items.map((item: any) => `
          <div class="item">
            <span>${item.name.substring(0, 20)}</span>
            <span>${item.price}</span>
          </div>
          <div class="item">
            <span>  ${item.quantity} x = ${item.total}</span>
          </div>
        `).join('')}

        <div class="totals">
          <div class="total-row">
            <span>Subtotal:</span>
            <span>$${lastSaleData.subtotal?.toFixed(2) || '0.00'}</span>
          </div>
          <div class="total-row">
            <span>IVA:</span>
            <span>$${lastSaleData.tax?.toFixed(2) || '0.00'}</span>
          </div>
          <div class="total-row grand-total">
            <span>TOTAL:</span>
            <span>$${lastSaleData.total?.toFixed(2) || '0.00'}</span>
          </div>
        </div>

        <div class="footer">
          <p>Pago: ${lastSaleData.paymentMethod}</p>
          ${lastSaleData.cashReceived ? `<p>Efectivo: $${lastSaleData.cashReceived?.toFixed(2)}</p>` : ''}
          ${lastSaleData.change ? `<p>Cambio: $${lastSaleData.change?.toFixed(2)}</p>` : ''}
          <p>¡GRACIAS POR SU COMPRA!</p>
          <p>================================</p>
        </div>
      </body>
      </html>
    `;

    setShowPrinterModal(false);
    
    const result = await printToSelectedPrinter(
      printer,
      printHtml,
      lastSaleData.ticketNumber
    );

    if (result.success) {
      toast.success('Ticket enviado a impresora');
    } else {
      toast.error(`Error: ${result.message}`);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header Moderno */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
        <div className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-3">
            <img src="/san-pedro.png" alt="Logo" className="h-10 w-auto" />
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
                Refaccionaria San Pedro
              </h1>
              <p className="text-xs text-slate-500">Punto de Venta</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            
            {user?.role !== "cajero" && (
              <>
                <button
                  onClick={() => window.location.href = "/dashboard"}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-100 text-cyan-700 hover:bg-cyan-200 transition-all duration-200"
                  title="Dashboard"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span className="text-sm font-medium hidden sm:inline">Dashboard</span>
                </button>
                <button
                  onClick={() => window.location.href = "/admin/products"}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all duration-200"
                  title="Administrar Productos"
                >
                  <Settings className="w-4 h-4" />
                  <span className="text-sm font-medium hidden sm:inline">Productos</span>
                </button>
                <button
                  onClick={() => window.location.href = "/ticket-config"}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-100 text-orange-700 hover:bg-orange-200 transition-all duration-200"
                  title="Configurar Tickets"
                >
                  <Settings className="w-4 h-4" />
                  <span className="text-sm font-medium hidden sm:inline">Tickets</span>
                </button>
                <button
                  onClick={() => window.location.href = "/inventory-receipt"}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-100 text-amber-700 hover:bg-amber-200 transition-all duration-200"
                  title="Ingreso de Inventario"
                >
                  <Package className="w-4 h-4" />
                  <span className="text-sm font-medium hidden sm:inline">Inventario</span>
                </button>
                <button
                  onClick={() => window.location.href = "/customers"}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-all duration-200"
                  title="Clientes"
                >
                  <Users className="w-4 h-4" />
                  <span className="text-sm font-medium hidden sm:inline">Clientes</span>
                </button>
                <button
                  onClick={() => window.location.href = "/payments"}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-100 text-teal-700 hover:bg-teal-200 transition-all duration-200"
                  title="Pagos a Crédito"
                >
                  <CreditCard className="w-4 h-4" />
                  <span className="text-sm font-medium hidden sm:inline">Pagos</span>
                </button>
              </>
            )}
            <button
              onClick={() => window.location.href = "/cash-drawer"}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-all duration-200"
              title="Cierre de Caja"
            >
              <Banknote className="w-4 h-4" />
              <span className="text-sm font-medium hidden sm:inline">Caja</span>
            </button>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100">
              <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-yellow-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-bold">
                  {user?.fullName?.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-sm font-medium text-slate-700 hidden sm:inline">
                {user?.fullName}
              </span>
            </div>
            <button
              onClick={() => {
                if (
                  confirm(
                    "¿Estás seguro de que quieres cerrar sesión? Asegúrate de haber cerrado la caja primero."
                  )
                ) {
                  logout();
                }
              }}
              className="p-2 rounded-xl text-red-600 hover:bg-red-50 transition-all duration-200"
              title="Cerrar Sesión"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden p-6 gap-6">
        {/* Panel de Productos */}
        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          {/* Barra de búsqueda */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, número de parte o código de barras..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full pl-12 pr-12 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 text-lg"
              autoFocus
            />
            {isSearching && (
              <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                <div className="animate-spin h-5 w-5 border-2 border-indigo-500 border-t-transparent rounded-full"></div>
              </div>
            )}
          </div>

          {/* Filtro de categorías con íconos */}
          {categories.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedCategory("")}
                className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all duration-200 ${
                  !selectedCategory
                    ? "bg-gradient-to-r from-red-500 to-yellow-500 text-white shadow-md"
                    : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                Todos
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all duration-200 flex items-center gap-2 ${
                    selectedCategory === cat.id
                      ? "bg-gradient-to-r from-red-500 to-yellow-500 text-white shadow-md"
                      : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                  }`}
                >
                  <span className="text-lg">{cat.icon}</span>
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Grid de productos */}
          <div className="flex-1 overflow-auto">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map((product) => {
                const category = categories.find(c => c.id === product.categoryId);
                return (
                  <button
                    key={product.id}
                    onClick={() => {
                      if (product.stock > 0) {
                        addToCart({
                          id: product.id,
                          name: product.name,
                          price: product.price,
                          quantity: 1,
                          stock: product.stock,
                        });
                        toast.success(`${product.name} agregado`);
                      } else {
                        toast.error("Producto sin stock");
                      }
                    }}
                    disabled={product.stock === 0}
                    className="group bg-white rounded-2xl p-4 text-left border border-slate-100 hover:shadow-xl transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <h3 className="font-semibold text-slate-800 text-sm mb-1 line-clamp-2">
                      {product.name}
                    </h3>
                    <p className="text-xl font-bold bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
                      ${formatPrice(product.price)}
                    </p>
                    {category && (
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                        <span>{category.icon}</span>
                        <span>{category.name}</span>
                      </p>
                    )}
                    <p className="text-xs text-slate-400 mt-1">
                      Stock: {product.stock}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Panel del Carrito */}
        <div className="w-96 flex flex-col gap-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 flex-1 flex flex-col overflow-hidden">
            <div className="bg-gradient-to-r from-red-500 to-yellow-500 p-4">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                Carrito de Ventas
              </h2>
              <p className="text-sm text-yellow-100 mt-1">
                {cart.length} {cart.length === 1 ? "producto" : "productos"}
              </p>
            </div>

            <div className="flex-1 overflow-auto p-4 space-y-2">
              {cart.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingCart className="w-16 h-16 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500">Carrito vacío</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Agrega productos para comenzar
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-50 rounded-xl p-3 hover:shadow-md transition-all duration-200"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <p className="font-medium text-slate-800">
                          {item.name}
                        </p>
                        <p className="text-sm text-slate-500">
                          ${formatPrice(item.price)} c/u
                        </p>
                      </div>
                      <p className="font-bold text-red-600">
                        ${(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 transition-all duration-200"
                        >
                          <Minus className="w-4 h-4 text-slate-600" />
                        </button>
                        <span className="font-medium w-8 text-center text-slate-700">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => {
                            if (item.quantity < item.stock) {
                              updateQuantity(item.id, item.quantity + 1);
                            } else {
                              toast.error("Stock insuficiente");
                            }
                          }}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 transition-all duration-200"
                        >
                          <Plus className="w-4 h-4 text-slate-600" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingItemId(item.id);
                            setEditingPrice(item.price.toString());
                          }}
                          className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 transition-all duration-200"
                          title="Editar precio"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-all duration-200"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-slate-100 p-4 space-y-3 bg-white">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="font-medium text-slate-800">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">IVA (16%)</span>
                  <span className="font-medium text-slate-800">
                    ${tax.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-slate-100">
                  <span className="text-slate-800">Total</span>
                  <span className="bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
                    ${grandTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setShowPaymentModal(true)}
                disabled={cart.length === 0 || isProcessing}
                className="w-full bg-gradient-to-r from-red-500 to-yellow-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {isProcessing ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Procesando...
                  </span>
                ) : (
                  "Proceder al Pago"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Pago */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-in fade-in zoom-in duration-300">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xl font-bold bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
                    Procesar Pago
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Total a pagar: {formatCurrency(grandTotal)}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setCashAmount(null);
                    setSelectedCustomer(null);
                  }}
                  className="p-2 rounded-lg hover:bg-slate-100 transition-all duration-200"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="space-y-5">
                <CustomerSelector
                  onSelectCustomer={setSelectedCustomer}
                  selectedCustomer={selectedCustomer}
                  showCreditOption={paymentMethod === "credit"}
                />

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Método de Pago
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => setPaymentMethod("cash")}
                      className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl transition-all duration-200 ${
                        paymentMethod === "cash"
                          ? "bg-gradient-to-r from-red-500 to-yellow-500 text-white shadow-md"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      <Banknote className="w-4 h-4" />
                      <span className="text-sm font-medium">Efectivo</span>
                    </button>
                    <button
                      onClick={() => setPaymentMethod("card")}
                      className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl transition-all duration-200 ${
                        paymentMethod === "card"
                          ? "bg-gradient-to-r from-red-500 to-yellow-500 text-white shadow-md"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      <CreditCard className="w-4 h-4" />
                      <span className="text-sm font-medium">Tarjeta</span>
                    </button>
                    <button
                      onClick={() => setPaymentMethod("transfer")}
                      className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl transition-all duration-200 ${
                        paymentMethod === "transfer"
                          ? "bg-gradient-to-r from-red-500 to-yellow-500 text-white shadow-md"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      <span className="text-sm font-medium">Transferencia</span>
                    </button>
                    <button
                      onClick={() => setPaymentMethod("credit")}
                      className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl transition-all duration-200 ${
                        paymentMethod === "credit"
                          ? "bg-gradient-to-r from-red-500 to-yellow-500 text-white shadow-md"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      <User className="w-4 h-4" />
                      <span className="text-sm font-medium">Crédito</span>
                    </button>
                  </div>
                </div>

                {paymentMethod === "credit" && selectedCustomer && (
                  <div className="bg-amber-50 rounded-xl p-3 border border-amber-200">
                    <p className="text-sm text-amber-800">
                      <strong>Crédito disponible:</strong>{" "}
                      {formatCurrency(selectedCustomer.creditLimit - selectedCustomer.currentCredit)}
                    </p>
                    <p className="text-xs text-amber-600 mt-1">
                      Esta venta se cargará al crédito del cliente
                    </p>
                  </div>
                )}

                {paymentMethod === "cash" && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Monto Recibido
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500 font-medium">
                        $
                      </span>
                      <input
                        type="number"
                        value={cashAmount === null ? "" : cashAmount}
                        onChange={(e) => {
                          const value = e.target.value;
                          setCashAmount(value === "" ? null : Number(value));
                        }}
                        onFocus={(e) => {
                          if (cashAmount === null || cashAmount === 0) {
                            e.target.select();
                          }
                        }}
                        placeholder="0.00"
                        step="0.01"
                        className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                        autoFocus
                      />
                    </div>
                    {cashAmount !== null && cashAmount > 0 && (
                      <div
                        className={`mt-3 p-3 rounded-xl ${
                          cashAmount >= grandTotal
                            ? "bg-emerald-50 border border-emerald-200"
                            : "bg-red-50 border border-red-200"
                        }`}
                      >
                        {cashAmount >= grandTotal ? (
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-emerald-700">
                              Cambio:
                            </span>
                            <span className="text-2xl font-bold text-emerald-700">
                              ${(cashAmount - grandTotal).toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-red-700">
                              Faltante:
                            </span>
                            <span className="text-2xl font-bold text-red-700">
                              ${(grandTotal - cashAmount).toFixed(2)}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => {
                      setShowPaymentModal(false);
                      setCashAmount(null);
                      setSelectedCustomer(null);
                    }}
                    className="flex-1 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition-all duration-200"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={processPayment}
                    disabled={
                      isProcessing ||
                      (paymentMethod === "cash" &&
                        (cashAmount === null || cashAmount < grandTotal)) ||
                      (paymentMethod === "credit" && !selectedCustomer)
                    }
                    className="flex-1 py-2.5 bg-gradient-to-r from-red-500 to-yellow-500 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isProcessing ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Procesando...
                      </span>
                    ) : (
                      "Confirmar Pago"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Vista previa del ticket */}
      {showTicketPreview && lastSaleData && (
        <TicketPreview
          ticketData={lastSaleData}
          onPrint={() => setShowPrinterModal(true)}
          onClose={() => setShowTicketPreview(false)}
        />
      )}

      {/* Modal Editar Precio */}
      {editingItemId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full animate-in fade-in zoom-in duration-300">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
                  Editar Precio
                </h3>
                <button
                  onClick={() => setEditingItemId(null)}
                  className="p-2 rounded-lg hover:bg-slate-100 transition-all duration-200"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Nuevo Precio
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500 font-medium">
                      $
                    </span>
                    <input
                      type="number"
                      value={editingPrice}
                      onChange={(e) => setEditingPrice(e.target.value)}
                      onFocus={(e) => e.target.select()}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t border-slate-100">
                  <button
                    onClick={() => setEditingItemId(null)}
                    className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition-all duration-200"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => {
                      const newPrice = parseFloat(editingPrice);
                      if (!isNaN(newPrice) && newPrice >= 0) {
                        updatePrice(editingItemId, newPrice);
                        toast.success('Precio actualizado');
                        setEditingItemId(null);
                      } else {
                        toast.error('Ingresa un precio válido');
                      }
                    }}
                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-500 to-yellow-500 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* PrinterSelector Modal */}
      {showPrinterModal && lastSaleData && (
        <PrinterSelector
          isOpen={showPrinterModal}
          onClose={() => setShowPrinterModal(false)}
          onSelect={handlePrintTicket}
          documentType="ticket"
          documentNumber={lastSaleData.ticketNumber}
        />
      )}
    </div>
  );
};

export default POS;
