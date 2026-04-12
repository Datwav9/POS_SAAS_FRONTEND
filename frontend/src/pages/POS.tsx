import React, { useState, useEffect } from "react";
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
  Sparkles,
  LayoutDashboard,
} from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";

interface Product {
  id: string;
  name: string;
  barcode: string;
  price: number;
  stock: number;
  category?: string;
}

const POS = () => {
  const { user, logout } = useAuth();
  const {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getTotal,
  } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [categories, setCategories] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<
    "cash" | "card" | "transfer"
  >("cash");
  const [cashAmount, setCashAmount] = useState<number | null>(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const response = await api.get("/products");
      setProducts(response.data);

      const uniqueCategories = [
        ...new Set(
          response.data.map((p: Product) => p.category).filter(Boolean),
        ),
      ];
      setCategories(uniqueCategories as string[]);
    } catch (error) {
      toast.error("Error al cargar productos");
    }
  };

  const handleBarcodeScan = async (barcode: string) => {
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
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && search) {
      handleBarcodeScan(search);
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      product.barcode?.includes(search);
    const matchesCategory =
      selectedCategory === "all" || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const total = getTotal();
  const tax = total * 0.16;
  const grandTotal = total + tax;

  const processPayment = async () => {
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
        subtotal: item.price * item.quantity,
        tax: item.price * item.quantity * 0.16,
        total: item.price * item.quantity * 1.16,
      })),
      paymentMethod,
      paymentDetails: {
        method: paymentMethod,
        ...(paymentMethod === "cash" &&
          cashAmount !== null && {
            amount: cashAmount,
            change: cashAmount - grandTotal,
          }),
      },
      subtotal: total,
      tax: tax,
      total: grandTotal,
    };

    try {
      const response = await api.post("/sales", saleData);
      toast.success(`¡Venta completada! Ticket: ${response.data.ticketNumber}`);
      clearCart();
      setShowPaymentModal(false);
      setCashAmount(null);
      loadProducts();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Error al procesar la venta",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const formatPrice = (price: number | string): string => {
    const num = typeof price === "string" ? parseFloat(price) : price;
    return isNaN(num) ? "0.00" : num.toFixed(2);
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header Moderno */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
        <div className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-2 rounded-xl shadow-lg">
              <ShoppingCart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                POS System
              </h1>
              <p className="text-xs text-slate-500">Punto de Venta Moderno</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user?.role !== "cajero" && (
              <button
                onClick={() => (window.location.href = "/admin/products")}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all duration-200"
              >
                <Settings className="w-4 h-4" />
                <span className="text-sm font-medium">Admin</span>
              </button>
            )}
            <button
              onClick={() => (window.location.href = "/dashboard")}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-100 text-cyan-700 hover:bg-cyan-200 transition-all duration-200"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="text-sm font-medium">Dashboard</span>
            </button>
            <button
              onClick={() => (window.location.href = "/cash-drawer")}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-all duration-200"
            >
              <Banknote className="w-4 h-4" />
              <span className="text-sm font-medium">Caja</span>
            </button>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100">
              <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-bold">
                  {user?.fullName?.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-sm font-medium text-slate-700">
                {user?.fullName}
              </span>
            </div>
            <button
              onClick={() => {
                if (
                  confirm(
                    "¿Estás seguro de que quieres cerrar sesión? Asegúrate de haber cerrado la caja primero.",
                  )
                ) {
                  logout();
                }
              }}
              className="p-2 rounded-xl text-red-600 hover:bg-red-50 transition-all duration-200"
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
          {/* Barra de búsqueda moderna */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nombre o código de barras..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 text-lg"
              autoFocus
            />
          </div>

          {/* Filtro de categorías */}
          {categories.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedCategory("all")}
                className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all duration-200 ${
                  selectedCategory === "all"
                    ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md"
                    : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                Todos
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all duration-200 ${
                    selectedCategory === cat
                      ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md"
                      : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Grid de productos */}
          <div className="flex-1 overflow-auto">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map((product) => (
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
                  <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-3 mb-3 group-hover:scale-110 transition-transform duration-300">
                    <Package className="w-8 h-8 text-white mx-auto" />
                  </div>
                  <h3 className="font-semibold text-slate-800 text-sm mb-1 line-clamp-2">
                    {product.name}
                  </h3>
                  <p className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    ${formatPrice(product.price)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Stock: {product.stock}
                    {product.category && (
                      <span className="block text-indigo-500 mt-0.5">
                        {product.category}
                      </span>
                    )}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Panel del Carrito */}
        <div className="w-96 flex flex-col gap-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 flex-1 flex flex-col overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-4">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                Carrito de Ventas
              </h2>
              <p className="text-sm text-indigo-100 mt-1">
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
                      <p className="font-bold text-indigo-600">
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
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-all duration-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
                    ${total.toFixed(2)}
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
                  <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    ${grandTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setShowPaymentModal(true)}
                disabled={cart.length === 0 || isProcessing}
                className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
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

      {/* Modal de Pago Moderno */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-in fade-in zoom-in duration-300">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    Procesar Pago
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Total a pagar: ${grandTotal.toFixed(2)}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setCashAmount(null);
                  }}
                  className="p-2 rounded-lg hover:bg-slate-100 transition-all duration-200"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Método de Pago
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => setPaymentMethod("cash")}
                      className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl transition-all duration-200 ${
                        paymentMethod === "cash"
                          ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md"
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
                          ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md"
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
                          ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      <span className="text-sm font-medium">Transferencia</span>
                    </button>
                  </div>
                </div>

                {paymentMethod === "cash" && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Monto Recibido
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500 font-medium">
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
                        className="w-full pl-8 pr-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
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
                        (cashAmount === null || cashAmount < grandTotal))
                    }
                    className="flex-1 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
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
    </div>
  );
};

export default POS;
