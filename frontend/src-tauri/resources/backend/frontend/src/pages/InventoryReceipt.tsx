import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search, Package, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useBarcodeScanner } from "../hooks/useBarcodeScanner";
import api from "../services/api";

interface Product {
  id: string;
  name: string;
  barcode: string;
  partNumber: string;
  stock: number;
  price: number;
  category: { name: string };
}

interface Movement {
  id: string;
  product: Product;
  quantity: number;
  previousStock: number;
  newStock: number;
  createdAt: string;
}

export const InventoryReceipt: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const { isScannerActive } = useBarcodeScanner(
    handleBarcodeDetected,
    { enabled: showModal }
  );

  // Buscar productos
  const handleSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (query.length < 2) {
      setProducts([]);
      return;
    }

    try {
      const response = await api.get("/inventory/search", { params: { query } });
      setProducts(response.data);
    } catch (error) {
      console.error("Error searching products:", error);
      setProducts([]);
    }
  };

  function handleBarcodeDetected(barcode: string) {
    // Buscar producto por barcode directamente en el API
    const searchProduct = async () => {
      try {
        const response = await api.get("/inventory/search", { params: { query: barcode } });
        const foundProducts = response.data;
        
        if (foundProducts.length === 1) {
          // Si encuentra exactamente un producto, lo selecciona directamente
          setSelectedProduct(foundProducts[0]);
          setSearchQuery("");
          setProducts([]);
        } else if (foundProducts.length > 1) {
          // Si encuentra varios, muestra la lista
          setProducts(foundProducts);
          setSearchQuery(barcode);
        } else {
          // No encontró nada
          toast.error("Producto no encontrado");
          setProducts([]);
        }
        
        // Focus en cantidad si ya hay producto seleccionado
        if (foundProducts.length === 1) {
          setTimeout(() => {
            const quantityInput = document.getElementById("quantity");
            if (quantityInput) quantityInput.focus();
          }, 100);
        }
      } catch (error) {
        console.error("Error searching product:", error);
        toast.error("Error al buscar producto");
      }
    };
    
    searchProduct();
  }

  // Seleccionar producto de la lista
  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setSearchQuery("");
    setProducts([]);
    setTimeout(() => {
      const quantityInput = document.getElementById("quantity");
      if (quantityInput) quantityInput.focus();
    }, 100);
  };

  // Agregar stock
  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProduct || !quantity || parseInt(quantity) <= 0) {
      toast.error("Selecciona un producto e ingresa cantidad válida");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/inventory/add-stock", {
        productId: selectedProduct.id,
        quantity: parseInt(quantity),
        reference: reference || null,
        notes: notes || null
      });

      toast.success(`Stock agregado: +${quantity} unidades`);

      // Agregar movimiento a la lista
      setMovements([response.data.movement, ...movements]);

      // Limpiar formulario
      setSelectedProduct(null);
      setQuantity("");
      setReference("");
      setNotes("");
      setShowModal(false);

      // Re-cargar historial
      await loadMovements();
    } catch (error: any) {
      console.error("Error adding stock:", error);
      toast.error(error.response?.data?.message || "Error al agregar stock");
    } finally {
      setLoading(false);
    }
  };

  // Cargar historial de movimientos
  const loadMovements = async () => {
    try {
      const response = await api.get("/inventory/movements", {
        params: { limit: 20, offset: 0 }
      });
      setMovements(response.data.movements);
    } catch (error) {
      console.error("Error loading movements:", error);
    }
  };

  // Cargar datos iniciales
  React.useEffect(() => {
    loadMovements();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/pos")}
            className="p-2 hover:bg-white rounded-lg transition"
          >
            <ArrowLeft className="w-6 h-6 text-slate-700" />
          </button>
          <h1 className="text-3xl font-bold text-slate-900">Ingreso de Inventario</h1>
        </div>
        <button
          onClick={() => {
            setShowModal(true);
            setTimeout(() => searchRef.current?.focus(), 100);
          }}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Nuevo Ingreso
        </button>
      </div>

      {/* Modal de ingreso */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-6 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900">Agregar Stock</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddStock} className="p-6 space-y-4">
              {/* Búsqueda de producto */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Buscar Producto
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input
                    ref={searchRef}
                    type="text"
                    value={searchQuery}
                    onChange={handleSearch}
                    placeholder="Por nombre, barcode o número de parte..."
                    data-barcode-input
                    className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  {isScannerActive && (
                    <div className="absolute right-3 top-3 w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                  )}

                  {/* Lista de productos encontrados */}
                  {products.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto z-10">
                      {products.map(product => (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => handleSelectProduct(product)}
                          className="w-full text-left px-4 py-2 hover:bg-blue-50 border-b last:border-b-0 transition"
                        >
                          <div className="font-medium text-slate-900">{product.name}</div>
                          <div className="text-sm text-slate-500">
                            {product.barcode} {product.category && `• ${product.category.name}`}
                          </div>
                          <div className="text-xs text-slate-400">
                            Stock actual: {product.stock}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Producto seleccionado */}
              {selectedProduct && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Package className="w-5 h-5 text-blue-600 mt-1 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="font-bold text-slate-900">{selectedProduct.name}</div>
                      <div className="text-sm text-slate-600">
                        Barcode: {selectedProduct.barcode}
                      </div>
                      <div className="text-sm text-slate-600">
                        Stock actual: <span className="font-bold">{selectedProduct.stock}</span>
                      </div>
                      <div className="text-sm text-slate-600">
                        Precio: ${Number(selectedProduct.price).toFixed(2)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Cantidad */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Cantidad a Ingresar
                </label>
                <input
                  id="quantity"
                  type="number"
                  value={quantity}
                  onChange={e => setQuantity(e.target.value)}
                  placeholder="0"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              {/* Referencia */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Referencia (Opcional)
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={e => setReference(e.target.value)}
                  placeholder="Número de compra, factura, etc."
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              {/* Notas */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Notas (Opcional)
                </label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Observaciones adicionales..."
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>

              {/* Botones */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border rounded-lg text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !selectedProduct || !quantity}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 transition"
                >
                  {loading ? "Guardando..." : "Confirmar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Historial de movimientos */}
      <div className="bg-white rounded-xl shadow-sm">
        <div className="px-6 py-4 border-b">
          <h2 className="text-xl font-bold text-slate-900">
            Historial de Ingresos ({movements.length})
          </h2>
        </div>

        {movements.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No hay ingresos de inventario aún</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">
                    Producto
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">
                    Barcode
                  </th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-700">
                    Cantidad
                  </th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-700">
                    Stock Anterior
                  </th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-700">
                    Stock Nuevo
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">
                    Fecha
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {movements.map(movement => (
                  <tr key={movement.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">
                        {movement.product.name}
                      </div>
                      <div className="text-sm text-slate-500">
                        {movement.product.category?.name || "Sin categoría"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {movement.product.barcode}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="inline-block bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold">
                        +{movement.quantity}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-slate-600">
                      {movement.previousStock}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-slate-900">
                      {movement.newStock}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {new Date(movement.createdAt).toLocaleDateString("es-MX", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default InventoryReceipt;
