import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, 
  Pencil, 
  Trash2, 
  Search,
  X,
  Package,
  ArrowLeft,
  Layers,
  Barcode,
  Download
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useBarcodeScanner } from '../hooks/useBarcodeScanner';
import { open } from '@tauri-apps/plugin-dialog';

interface Product {
  id: string;
  name: string;
  barcode: string;
  price: number | string;
  cost: number | string;
  marginPercentage: number;
  stock: number;
  categoryId: string;
  category?: {
    id: string;
    name: string;
    icon: string;
    color: string;
  };
  suppliers?: Supplier[];
  partNumber?: string;
  brand?: string;
  requiresExpiry: boolean;
  expiryDate?: string;
  taxRate: number;
  description?: string;
  isActive: boolean;
}

interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

interface Supplier {
  id: string;
  name: string;
}

const formatPrice = (price: number | string | undefined): string => {
  if (price === undefined || price === null) return '0.00';
  const num = typeof price === 'string' ? parseFloat(price) : price;
  return isNaN(num) ? '0.00' : num.toFixed(2);
};

const AdminProducts = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [generatedBarcode, setGeneratedBarcode] = useState<string>('');
  const [isGeneratingBarcode, setIsGeneratingBarcode] = useState(false);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const barcodeSvgRef = useRef<SVGSVGElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [scannerDetected, setScannerDetected] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    barcode: '',
    price: '',
    cost: '',
    marginPercentage: 35,
    stock: '',
    categoryId: '',
    supplierIds: [] as string[],
    partNumber: '',
    brand: '',
    requiresExpiry: false,
    expiryDate: '',
    taxRate: '16',
    description: ''
  });

  useEffect(() => {
    loadProducts();
    loadCategories();
    loadSuppliers();
  }, []);

  // Handler para el escaneo de códigos de barras
  const handleBarcodeScanned = (barcode: string) => {
    setFormData({ ...formData, barcode: barcode.trim() });
    toast.success(`✓ Código de barras escaneado: ${barcode.trim()}`, {
      duration: 2000,
      position: 'top-center'
    });
  };

  // Función para probar el scanner
  const testScanner = () => {
    toast.loading('📱 Escanea cualquier código de barras ahora...', {
      duration: 3000,
      position: 'top-center',
      id: 'scanner-test'
    });
  };

  // Hook para capturar códigos de barras (solo activo cuando el modal está abierto)
  useBarcodeScanner(handleBarcodeScanned, {
    minLength: 3,
    timeout: 50,
    enabled: showModal, // Solo escuchar cuando el modal está abierto
    onScannerDetected: setScannerDetected // Callback cuando se detecta scanner
  });

  useEffect(() => {
    filterProducts();
  }, [search, products]);

  const loadProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data);
      setFilteredProducts(response.data);
    } catch (error) {
      toast.error('Error al cargar productos');
    }
  };

  const loadCategories = async () => {
    try {
      const response = await api.get('/categories?isActive=true');
      setCategories(response.data);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const loadSuppliers = async () => {
    try {
      const response = await api.get('/suppliers?isActive=true');
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error loading suppliers:', error);
    }
  };

  const filterProducts = () => {
    if (!search) {
      setFilteredProducts(products);
    } else {
      const filtered = products.filter(p => 
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.barcode?.includes(search) ||
        p.category?.name?.toLowerCase().includes(search.toLowerCase())
      );
      setFilteredProducts(filtered);
    }
  };

  const handleOpenModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        barcode: product.barcode || '',
        price: formatPrice(product.price),
        cost: formatPrice(product.cost),
        marginPercentage: product.marginPercentage || 35,
        stock: product.stock.toString(),
        categoryId: product.categoryId || '',
        supplierIds: product.suppliers?.map(s => s.id) || [],
        partNumber: product.partNumber || '',
        brand: product.brand || '',
        requiresExpiry: product.requiresExpiry,
        expiryDate: product.expiryDate ? product.expiryDate.split('T')[0] : '',
        taxRate: product.taxRate.toString(),
        description: product.description || ''
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        barcode: '',
        price: '',
        cost: '',
        marginPercentage: 35,
        stock: '',
        categoryId: '',
        supplierIds: [],
        partNumber: '',
        brand: '',
        requiresExpiry: false,
        expiryDate: '',
        taxRate: '16',
        description: ''
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const productData = {
      name: formData.name,
      barcode: formData.barcode || null,
      price: parseFloat(formData.price),
      cost: parseFloat(formData.cost) || 0,
      marginPercentage: formData.marginPercentage || 35,
      stock: parseInt(formData.stock),
      categoryId: formData.categoryId || null,
      supplierIds: formData.supplierIds,
      partNumber: formData.partNumber || null,
      brand: formData.brand || null,
      requiresExpiry: formData.requiresExpiry,
      expiryDate: formData.requiresExpiry ? formData.expiryDate : null,
      taxRate: parseFloat(formData.taxRate),
      description: formData.description || null,
      isActive: true
    };

    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, productData);
        toast.success('Producto actualizado');
      } else {
        await api.post('/products', productData);
        toast.success('Producto creado');
      }
      loadProducts();
      setShowModal(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al guardar producto');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (confirm(`¿Eliminar ${product.name}?`)) {
      try {
        await api.delete(`/products/${product.id}`);
        toast.success('Producto eliminado correctamente');
        loadProducts();
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'Error al eliminar producto';
        
        if (error.response?.status === 403) {
          toast.error('No tienes permisos suficientes para eliminar productos');
        } else if (error.response?.status === 404) {
          toast.error('Producto no encontrado');
        } else {
          toast.error(errorMessage);
        }
        console.error('Error al eliminar:', error);
      }
    }
  };

  const handleGenerateBarcode = async () => {
    if (!editingProduct) return;

    setIsGeneratingBarcode(true);
    try {
      const response = await api.patch(`/products/${editingProduct.id}/barcode/generate`);
      const newBarcode = response.data.product.barcode;
      setGeneratedBarcode(newBarcode);
      setFormData({ ...formData, barcode: newBarcode });
      setEditingProduct(response.data.product);
      setShowBarcodeModal(true);

      // Renderizar el código de barras después de que el modal esté montado
      setTimeout(() => {
        import('jsbarcode').then(({ default: JsBarcode }) => {
          if (barcodeSvgRef.current) {
            JsBarcode(barcodeSvgRef.current, newBarcode, {
              format: 'CODE128',
              width: 2,
              height: 100,
              displayValue: false
            });
          }
        });
      }, 150);

      // Recargar la tabla de productos
      await loadProducts();
      toast.success('Código de barras generado correctamente');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al generar código de barras');
    } finally {
      setIsGeneratingBarcode(false);
    }
  };

  const handleDownloadBarcode = () => {
    if (!generatedBarcode) return;

    import('jsbarcode').then(({ default: JsBarcode }) => {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('id', 'barcode-download-canvas');
      document.body.appendChild(canvas);

      JsBarcode(canvas, generatedBarcode, {
        format: 'CODE128',
        width: 2,
        height: 100,
        displayValue: true,
        fontSize: 16
      });

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `barcode-${generatedBarcode}.png`;
      link.click();
      document.body.removeChild(canvas);

      toast.success('Código de barras descargado');
    });
  };

  const handlePrintBarcode = () => {
    if (!generatedBarcode) return;

    import('jsbarcode').then(({ default: JsBarcode }) => {
      const canvas = document.createElement('canvas');
      document.body.appendChild(canvas);

      JsBarcode(canvas, generatedBarcode, {
        format: 'CODE128',
        width: 3,
        height: 150,
        displayValue: true,
        fontSize: 20
      });

      const imgData = canvas.toDataURL('image/png');
      document.body.removeChild(canvas);

      const productName = editingProduct?.name || 'Producto';
      const printWindow = window.open('', '', 'height=400,width=600');
      if (!printWindow) return;

      printWindow.document.write(`
        <html>
          <head><title>Imprimir Código de Barras</title></head>
          <body style="text-align:center;padding:20px;font-family:Arial;">
            <h2>Etiqueta de Producto</h2>
            <p style="font-size:16px;margin:20px 0;"><strong>${productName}</strong></p>
            <img src="${imgData}" style="max-width:100%;height:auto;">
            <p style="margin-top:20px;font-size:14px;color:#666;">Código: ${generatedBarcode}</p>
            <script>window.onload=function(){window.print();}<\/script>
          </body>
        </html>
      `);
      printWindow.document.close();
      toast.success('Enviado a impresora');
    });
  };

  const getCategoryInfo = (categoryId: string) => {
    return categories.find(c => c.id === categoryId);
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) {
      toast.error('Por favor selecciona un archivo');
      return;
    }

    const validTypes = ['text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
    if (!validTypes.includes(bulkFile.type) && !bulkFile.name.endsWith('.csv') && !bulkFile.name.endsWith('.xlsx')) {
      toast.error('Por favor selecciona un archivo CSV o XLSX');
      return;
    }

    setIsBulkUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', bulkFile);

      const response = await api.post('/products/bulk/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success(`${response.data.created} productos importados correctamente`);
      
      if (response.data.errors && response.data.errors.length > 0) {
        toast.error(`⚠️ ${response.data.errors.length} errores durante la importación`);
        response.data.errors.forEach((error: string) => {
          console.warn('Error:', error);
        });
      }

      setBulkFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setShowBulkUploadModal(false);
      loadProducts();
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || 'Error al importar productos';
      toast.error(errorMsg);
      console.error('Error en importación:', error);
    } finally {
      setIsBulkUploading(false);
    }
  };

  const handleOpenFileDialog = async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [
          { name: 'CSV/XLSX', extensions: ['csv', 'xlsx', 'xls'] }
        ]
      });

      if (selected && typeof selected === 'string') {
        try {
          // En Tauri, podemos usar fetch para leer el archivo desde la ruta del sistema
          const fileName = selected.split(/[\\\/]/).pop() || 'archivo';
          
          // Determinar tipo MIME basado en extensión
          let mimeType = 'text/csv';
          if (fileName.endsWith('.xlsx')) {
            mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          } else if (fileName.endsWith('.xls')) {
            mimeType = 'application/vnd.ms-excel';
          }
          
          // Usar convertFileSrc para convertir la ruta del sistema a una URL de Tauri
          const response = await fetch(decodeURIComponent(selected.replace(/\\/g, '/')));
          const blob = await response.blob();
          const file = new File([blob], fileName, { type: mimeType });
          
          setBulkFile(file);
          toast.success(`Archivo seleccionado: ${fileName}`);
        } catch (readError) {
          toast.error('Error al leer el archivo');
          console.error('Error reading file:', readError);
        }
      }
    } catch (error) {
      console.error('Error opening file dialog:', error);
      toast.error('Error al abrir el diálogo de archivos');
    } finally {
      setIsBulkUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
        <div className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.location.href = '/pos'}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all duration-200"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">Volver al POS</span>
            </button>
            <div className="bg-gradient-to-r from-red-500 to-yellow-500 p-2 rounded-xl shadow-lg">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
                Administrar Productos
              </h1>
              <p className="text-xs text-slate-500">Gestión completa del inventario</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.location.href = '/categories'}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-100 text-teal-700 hover:bg-teal-200 transition-all duration-200"
            >
              <Layers className="w-4 h-4" />
              <span className="text-sm font-medium">Categorías</span>
            </button>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100">
              <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-yellow-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-bold">
                  {user?.fullName?.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-sm font-medium text-slate-700">{user?.fullName}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="p-6">
        {/* Barra de herramientas */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6">
          <div className="flex flex-col md:flex-row justify-between gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por nombre, código de barras o categoría..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
              />
            </div>
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-500 to-yellow-500 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200 hover:scale-105"
            >
              <Plus className="w-5 h-5" />
              <span>Nuevo Producto</span>
            </button>
            <button
              onClick={() => setShowBulkUploadModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200 hover:scale-105"
            >
              <Download className="w-5 h-5" />
              <span>Importar CSV/XLSX</span>
            </button>
          </div>
        </div>

        {/* Tabla de productos */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-gradient-to-r from-slate-50 to-slate-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Producto
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Código
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Categoría
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Precio
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Costo
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {filteredProducts.map((product) => {
                  const category = getCategoryInfo(product.categoryId);
                  return (
                    <tr key={product.id} className="hover:bg-slate-50 transition-colors duration-200">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-yellow-500 rounded-xl flex items-center justify-center">
                            <Package className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <div className="text-sm font-medium text-slate-900">
                              {product.name}
                            </div>
                            <div className="text-xs text-slate-500">
                              Margen: {product.marginPercentage || 35}%
                            </div>
                            {(product.partNumber || product.brand) && (
                              <div className="text-xs text-slate-500">
                                {product.partNumber && `Parte: ${product.partNumber}`}
                                {product.partNumber && product.brand && ' | '}
                                {product.brand && `Marca: ${product.brand}`}
                              </div>
                            )}
                          </div>
                        </div>
                       </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                        {product.barcode || '—'}
                       </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {category ? (
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{category.icon}</span>
                            <span className="px-2 py-1 bg-slate-100 rounded-lg text-xs text-slate-600">
                              {category.name}
                            </span>
                          </div>
                        ) : (
                          <span className="px-2 py-1 bg-slate-100 rounded-lg text-xs text-slate-400">
                            Sin categoría
                          </span>
                        )}
                       </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-red-600">
                        ${formatPrice(product.price)}
                       </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-slate-600">
                        ${formatPrice(product.cost)}
                       </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                          product.stock <= 5 
                            ? 'bg-red-100 text-red-700' 
                            : product.stock <= 10 
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {product.stock} unidades
                        </span>
                       </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <button
                          onClick={() => handleOpenModal(product)}
                          className="text-red-600 hover:text-red-700 mr-3 transition-colors"
                        >
                          <Pencil className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(product)}
                          className="text-red-500 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                       </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {filteredProducts.length === 0 && (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No se encontraron productos</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de producto */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-8 animate-in fade-in zoom-in duration-300">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
                  {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {editingProduct ? 'Modifica los datos del producto' : 'Agrega un nuevo producto al inventario'}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 transition-all duration-200"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Nombre *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Código de barras</label>
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        data-barcode-input="true"
                        placeholder="Escanea un código de barras o escribelo manualmente"
                        value={formData.barcode}
                        onChange={(e) => setFormData({...formData, barcode: e.target.value})}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                      />
                      {scannerDetected && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                          <span className="text-xs text-green-600 font-medium">Scanner Activo</span>
                        </div>
                      )}
                    </div>
                    {!formData.barcode && (
                      <>
                        <button
                          type="button"
                          onClick={testScanner}
                          title="Prueba el scanner escaneando ahora"
                          className="px-4 py-2.5 bg-green-100 text-green-700 rounded-xl font-medium hover:bg-green-200 transition-all duration-200 flex items-center gap-2 whitespace-nowrap"
                        >
                          📱
                          <span className="text-sm">Probar</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleGenerateBarcode}
                          disabled={isGeneratingBarcode || !editingProduct}
                          title={!editingProduct ? 'Guarda el producto primero para generar barcode' : ''}
                          className="px-4 py-2.5 bg-red-100 text-red-700 rounded-xl font-medium hover:bg-red-200 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
                        >
                          <Barcode className="w-4 h-4" />
                          {isGeneratingBarcode ? 'Generando...' : 'Generar'}
                        </button>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-2 flex items-center gap-2">
                    {scannerDetected ? (
                      <>
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                        <span>✓ Scanner detectado - listo para escanear</span>
                      </>
                    ) : (
                      <>
                        <Barcode className="w-3 h-3" />
                        <span>Scanner compatible - escaneará automáticamente</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Categoría</label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                  >
                    <option value="">Sin categoría</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {cat.icon} {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Proveedores</label>
                  <select
                    multiple
                    value={formData.supplierIds}
                    onChange={(e) => {
                      const selected = Array.from(e.target.selectedOptions, option => option.value);
                      setFormData({...formData, supplierIds: selected});
                    }}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200 min-h-[100px]"
                  >
                    {suppliers.map(supp => (
                      <option key={supp.id} value={supp.id}>
                        {supp.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500 mt-1">Usa Ctrl+Click para seleccionar múltiples proveedores</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Costo</label>
                  <input
                      type="number"
                      step="0.01"
                      value={formData.cost}
                      onChange={(e) => {
                        const cost = parseFloat(e.target.value) || 0;
                        const margin = formData.marginPercentage || 35;
                        setFormData({
                          ...formData,
                          cost: e.target.value,
                          price: (cost * (1 + margin / 100)).toString()
                        });
                      }}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Precio *</label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({...formData, price: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                  />
                </div>


                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Margen de Ganancia (%)
                  </label>
                  <input
                    type="number"
                    value={formData.marginPercentage || 35}
                    onChange={(e) => {
                      const margin = parseFloat(e.target.value) || 35;
                      setFormData({
                        ...formData,
                        marginPercentage: margin,
                        price: formData.cost
                          ? (parseFloat(formData.cost.toString()) * (1 + margin / 100)).toString()
                          : formData.price
                      });
                    }}
                    step="0.01"
                    min="0"
                    placeholder="35"
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Stock inicial *</label>
                  <input
                    type="number"
                    required
                    value={formData.stock}
                    onChange={(e) => setFormData({...formData, stock: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Número de Parte</label>
                  <input
                    type="text"
                     placeholder="Código de pieza, referencia..."
                    value={formData.partNumber}
                    onChange={(e) => setFormData({...formData, partNumber: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Marca</label>
                  <input
                    type="text"
                    placeholder="Fabricante, marca..."
                    value={formData.brand}
                    onChange={(e) => setFormData({...formData, brand: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">IVA (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.taxRate}
                    onChange={(e) => setFormData({...formData, taxRate: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.requiresExpiry}
                      onChange={(e) => setFormData({...formData, requiresExpiry: e.target.checked})}
                      className="w-4 h-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                    />
                    <span className="text-sm font-medium text-slate-700">Producto con fecha de caducidad</span>
                  </label>
                </div>

                {formData.requiresExpiry && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Fecha de caducidad</label>
                    <input
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => setFormData({...formData, expiryDate: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                    />
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Descripción</label>
                  <textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200"
                    placeholder="Descripción del producto..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition-all duration-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-yellow-500 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200 disabled:opacity-50"
                >
                  {isLoading ? 'Guardando...' : (editingProduct ? 'Actualizar' : 'Crear')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de código de barras generado */}
      {showBarcodeModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-in fade-in zoom-in duration-300">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-slate-800">Código de Barras Generado</h2>
                <button
                  onClick={() => setShowBarcodeModal(false)}
                  className="p-2 rounded-lg hover:bg-slate-100 transition-all duration-200"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="bg-slate-50 p-6 rounded-xl flex flex-col items-center gap-4 my-4">
                <svg ref={barcodeSvgRef} style={{ maxWidth: '100%' }}></svg>
                <p className="text-center text-slate-600 font-mono text-sm">{generatedBarcode}</p>
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={handleDownloadBarcode}
                  className="px-4 py-2 bg-blue-100 text-blue-700 rounded-xl font-medium hover:bg-blue-200 transition-all duration-200 flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Descargar
                </button>
                <button
                  onClick={handlePrintBarcode}
                  className="px-4 py-2 bg-red-500 text-white rounded-xl font-medium hover:bg-indigo-600 transition-all duration-200"
                >
                  Imprimir
                </button>
                <button
                  onClick={() => setShowBarcodeModal(false)}
                  className="px-4 py-2 bg-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-300 transition-all duration-200"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de importación masiva */}
      {showBulkUploadModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-in fade-in zoom-in duration-300">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-slate-800">Importar Productos</h2>
                <button
                  onClick={() => setShowBulkUploadModal(false)}
                  className="p-2 rounded-lg hover:bg-slate-100 transition-all duration-200"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Selecciona un archivo CSV o XLSX
                  </label>
                  <div
                    className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all duration-200"
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.add('border-blue-500', 'bg-blue-50');
                    }}
                    onDragLeave={(e) => {
                      e.currentTarget.classList.remove('border-blue-500', 'bg-blue-50');
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.remove('border-blue-500', 'bg-blue-50');
                      const file = e.dataTransfer.files[0];
                      if (file && (file.name.endsWith('.csv') || file.name.endsWith('.xlsx'))) {
                        setBulkFile(file);
                      } else {
                        toast.error('Por favor arrastra un archivo CSV o XLSX');
                      }
                    }}
                    onClick={handleOpenFileDialog}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.xlsx"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setBulkFile(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                    <Download className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                    <p className="text-sm font-medium text-slate-700">
                      {bulkFile ? bulkFile.name : 'Haz clic o arrastra un archivo'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">CSV o XLSX</p>
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-lg">
                  <p className="text-xs text-slate-600">
                    <strong>Formato esperado:</strong> name, barcode, price, cost, stock, categoryName, etc.
                  </p>
                </div>

                <div className="flex gap-3 justify-end">
                  <button
                    onClick={() => setShowBulkUploadModal(false)}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition-all duration-200"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleBulkUpload}
                    disabled={!bulkFile || isBulkUploading}
                    className="px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200 disabled:opacity-50 flex items-center gap-2"
                  >
                    {isBulkUploading ? 'Importando...' : 'Importar'}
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

export default AdminProducts;
