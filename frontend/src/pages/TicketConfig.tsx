import React, { useState, useEffect } from 'react';
import { Upload, Save, Eye, EyeOff, Settings, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

interface TicketConfig {
  id: string;
  logo: string;
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  companyAddress: string;
  companyRfc: string;
  showTicketNumber: boolean;
  showDate: boolean;
  showCustomer: boolean;
  showCustomerPhone: boolean;
  showCustomerEmail: boolean;
  showProductCode: boolean;
  showProductDescription: boolean;
  showQuantity: boolean;
  showUnitPrice: boolean;
  showSubtotal: boolean;
  showTaxBreakdown: boolean;
  showTotal: boolean;
  showPaymentMethod: boolean;
  footerNote: string;
  fieldOrder: string[];
  primaryColor: string;
  backgroundColor: string;
}

const TicketConfig = () => {
  const [config, setConfig] = useState<TicketConfig | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const navigate = useNavigate();

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/ticket-config');
      setConfig(response.data);
      if (response.data.logo) {
        setLogoPreview(response.data.logo);
      }
    } catch (error) {
      toast.error('Error al cargar configuración');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar que sea imagen
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor selecciona una imagen');
      return;
    }

    // Validar tamaño (máx 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('La imagen no debe superar 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setLogoPreview(base64);
      setConfig({ ...config!, logo: base64 });
    };
    reader.readAsDataURL(file);
  };

  const handleFieldToggle = (field: keyof TicketConfig) => {
    if (config && typeof config[field] === 'boolean') {
      setConfig({ ...config, [field]: !config[field] });
    }
  };

  const handleInputChange = (field: keyof TicketConfig, value: any) => {
    if (config) {
      setConfig({ ...config, [field]: value });
    }
  };

  const handleSave = async () => {
    if (!config) return;
    setIsSaving(true);
    try {
      await api.put('/ticket-config', config);
      toast.success('Configuración guardada correctamente');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al guardar configuración');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando configuración...</p>
        </div>
      </div>
    );
  }

  if (!config) {
    return <div className="text-center py-12">No se pudo cargar la configuración</div>;
  }

  return (
    <div className="p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/pos')}
            className="flex items-center gap-2 px-4 py-2 mb-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
          >
            <ArrowLeft className="w-5 h-5" />
            Volver al POS
          </button>
          <div className="flex items-center gap-3 mb-2">
            <Settings className="w-8 h-8 text-indigo-600" />
            <h1 className="text-3xl font-bold text-slate-800">Configuración de Tickets</h1>
          </div>
          <p className="text-slate-600">Personaliza el diseño de tus tickets de venta</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Formulario */}
          <div className="lg:col-span-2 space-y-6">
            {/* Logo */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Logo de la Empresa</h2>
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-indigo-400 transition-colors">
                {logoPreview ? (
                  <div className="flex flex-col items-center gap-4">
                    <img src={logoPreview} alt="Logo" className="h-24 object-contain" />
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      <div className="flex items-center gap-2 px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 font-medium">
                        <Upload className="w-4 h-4" />
                        Cambiar Logo
                      </div>
                    </label>
                  </div>
                ) : (
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <div className="flex flex-col items-center gap-3">
                      <Upload className="w-12 h-12 text-slate-400" />
                      <div>
                        <p className="font-medium text-slate-700">Sube tu logo</p>
                        <p className="text-sm text-slate-500">PNG, JPG (máx 2MB)</p>
                      </div>
                    </div>
                  </label>
                )}
              </div>
            </div>

            {/* Datos de la Empresa */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Datos de la Empresa</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Nombre</label>
                  <input
                    type="text"
                    value={config.companyName}
                    onChange={(e) => handleInputChange('companyName', e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Teléfono</label>
                  <input
                    type="text"
                    value={config.companyPhone}
                    onChange={(e) => handleInputChange('companyPhone', e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Correo</label>
                  <input
                    type="email"
                    value={config.companyEmail}
                    onChange={(e) => handleInputChange('companyEmail', e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Dirección</label>
                  <textarea
                    rows={3}
                    value={config.companyAddress}
                    onChange={(e) => handleInputChange('companyAddress', e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">RFC</label>
                  <input
                    type="text"
                    value={config.companyRfc || ''}
                    onChange={(e) => handleInputChange('companyRfc', e.target.value)}
                    placeholder="Ej: ABC123456XYZ"
                    maxLength={13}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Campos del Ticket */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Campos a Mostrar</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { key: 'showTicketNumber', label: 'Número de Ticket' },
                  { key: 'showDate', label: 'Fecha' },
                  { key: 'showCustomer', label: 'Cliente' },
                  { key: 'showCustomerPhone', label: 'Teléfono del Cliente' },
                  { key: 'showCustomerEmail', label: 'Email del Cliente' },
                  { key: 'showProductCode', label: 'Código del Producto' },
                  { key: 'showProductDescription', label: 'Descripción del Producto' },
                  { key: 'showQuantity', label: 'Cantidad' },
                  { key: 'showUnitPrice', label: 'Precio Unitario' },
                  { key: 'showSubtotal', label: 'Subtotal' },
                  { key: 'showTaxBreakdown', label: 'Desglose de Impuestos' },
                  { key: 'showTotal', label: 'Total' },
                  { key: 'showPaymentMethod', label: 'Método de Pago' }
                ].map((field) => (
                  <button
                    key={field.key}
                    onClick={() => handleFieldToggle(field.key as keyof TicketConfig)}
                    className={`p-3 rounded-lg border-2 transition-all text-left font-medium flex items-center gap-2 ${
                      config[field.key as keyof TicketConfig]
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {config[field.key as keyof TicketConfig] ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                    {field.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Nota al Pie */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Nota Personalizada</h2>
              <textarea
                rows={4}
                value={config.footerNote}
                onChange={(e) => handleInputChange('footerNote', e.target.value)}
                placeholder="Mensaje que aparecerá al pie del ticket"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Botón Guardar */}
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-200 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" />
              {isSaving ? 'Guardando...' : 'Guardar Configuración'}
            </button>
          </div>

          {/* Preview */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Vista Previa</h2>
              <div className="bg-slate-100 p-4 rounded-lg max-h-[600px] overflow-y-auto" style={{ width: '280px', fontSize: '11px', fontFamily: 'Courier New' }}>
                {/* Logo */}
                {logoPreview && (
                  <div className="text-center mb-3 pb-3 border-b border-slate-300">
                    <img src={logoPreview} alt="Logo" className="h-12 object-contain mx-auto" />
                  </div>
                )}

                {/* Datos Empresa */}
                {config.companyName && (
                  <div className="text-center mb-2">
                    <p className="font-bold">{config.companyName}</p>
                  </div>
                )}
                {config.companyPhone && <p className="text-center text-xs mb-1">Tel: {config.companyPhone}</p>}
                {config.companyEmail && <p className="text-center text-xs mb-1">Email: {config.companyEmail}</p>}
                {config.companyRfc && <p className="text-center text-xs mb-1">RFC: {config.companyRfc}</p>}
                {config.companyAddress && <p className="text-center text-xs mb-3 pb-3 border-b border-slate-300">{config.companyAddress}</p>}

                {/* Separador */}
                <div className="text-center mb-2 text-slate-400">{'='.repeat(32)}</div>

                {/* Ticket Sample */}
                {config.showTicketNumber && <p className="mb-1">Ticket: #0001</p>}
                {config.showDate && <p className="mb-2">Fecha: 2024-08-26 10:30</p>}

                {config.showCustomer && <p className="mb-1">Cliente: Cliente Demo</p>}
                {config.showCustomerPhone && <p className="mb-1">Tel: 555-1234</p>}
                {config.showCustomerEmail && <p className="mb-2">Email: cliente@example.com</p>}

                <div className="text-center my-2 text-slate-400">-</div>

                {/* Items */}
                {(config.showProductDescription || config.showQuantity || config.showUnitPrice || config.showSubtotal) && (
                  <div className="mb-2 pb-2 border-b border-slate-300">
                    <p className="mb-1 font-bold">Artículos</p>
                    {config.showProductDescription && <p>Producto Demo x{config.showQuantity ? '2' : ''}</p>}
                    {config.showUnitPrice && <p>Precio: $100.00</p>}
                    {config.showSubtotal && <p>Subtotal: $200.00</p>}
                  </div>
                )}

                {/* Totales */}
                {(config.showTaxBreakdown || config.showTotal) && (
                  <div className="mb-2 pb-2 border-b border-slate-300">
                    {config.showTaxBreakdown && <p>Impuesto (16%): $32.00</p>}
                    {config.showTotal && <p className="font-bold">TOTAL: $232.00</p>}
                  </div>
                )}

                {config.showPaymentMethod && <p className="mb-2">Pago: Efectivo</p>}

                {/* Nota */}
                {config.footerNote && (
                  <div className="text-center mt-3 pt-3 border-t border-slate-300 text-xs">
                    <p>{config.footerNote}</p>
                  </div>
                )}

                <div className="text-center mt-2 text-slate-400">{'='.repeat(32)}</div>
                <p className="text-center text-xs mt-2 text-slate-500">¡Gracias por su compra!</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketConfig;
