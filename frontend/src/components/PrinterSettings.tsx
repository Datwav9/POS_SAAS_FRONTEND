import React, { useState } from "react";
import { X } from "lucide-react";
import { useSelectedPrinter } from "../hooks/useSelectedPrinter";

interface PrinterSettingsProps {
  isOpen?: boolean;
  onClose?: () => void;
}

interface DetectedPrinter {
  name: string;
  deviceName: string;
  description?: string;
}

interface Printer {
  id: string;
  name: string;
  deviceName: string;
  isDefault: boolean;
  paperSize: "58mm" | "80mm" | "A4";
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export const PrinterSettings: React.FC<PrinterSettingsProps> = ({ isOpen = true, onClose }) => {
  const {
    printers,
    loading,
    error,
    fetchPrinters,
    detectPrinters,
    savePrinter,
    setDefaultPrinter,
    deletePrinter
  } = useSelectedPrinter();

  const [showDetectionModal, setShowDetectionModal] = useState(false);
  const [detectedPrinters, setDetectedPrinters] = useState<DetectedPrinter[]>([]);
  const [detectingPrinters, setDetectingPrinters] = useState(false);
  const [newPrinterForm, setNewPrinterForm] = useState({
    name: "",
    deviceName: "",
    paperSize: "80mm" as "58mm" | "80mm" | "A4",
    description: ""
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const closeModal = () => {
    if (onClose) onClose();
  };

  if (!isOpen) return null;

  const handleDetect = async () => {
    setDetectingPrinters(true);
    try {
      const detected = await detectPrinters();
      setDetectedPrinters(detected);
      setShowDetectionModal(true);
    } catch (err) {
      alert("Error detectando impresoras: " + (err as any).message);
    } finally {
      setDetectingPrinters(false);
    }
  };

  const handleAddDetected = async (printer: DetectedPrinter) => {
    try {
      setSubmitting(true);
      await savePrinter({
        name: printer.name,
        deviceName: printer.deviceName,
        paperSize: "80mm",
        description: printer.description
      });
      await fetchPrinters();
      setDetectedPrinters(detectedPrinters.filter(p => p.deviceName !== printer.deviceName));
      alert("✅ Impresora agregada correctamente");
    } catch (err) {
      alert("Error agregando impresora: " + (err as any).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrinterForm.name || !newPrinterForm.deviceName) {
      alert("Por favor rellena todos los campos requeridos");
      return;
    }

    try {
      setSubmitting(true);
      await savePrinter(newPrinterForm);
      await fetchPrinters();
      setNewPrinterForm({ name: "", deviceName: "", paperSize: "80mm", description: "" });
      setShowAddForm(false);
      alert("✅ Impresora agregada correctamente");
    } catch (err) {
      alert("Error agregando impresora: " + (err as any).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (printerId: string) => {
    if (!confirm("¿Estás seguro de que deseas eliminar esta impresora?")) return;

    try {
      await deletePrinter(printerId);
      alert("✅ Impresora eliminada");
    } catch (err) {
      alert("Error eliminando impresora: " + (err as any).message);
    }
  };

  const handleSetDefault = async (printerId: string) => {
    try {
      await setDefaultPrinter(printerId);
      alert("✅ Impresora predeterminada actualizada");
    } catch (err) {
      alert("Error actualización: " + (err as any).message);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl w-full mx-4 max-h-96 flex items-center justify-center">
          <p className="text-center">Cargando impresoras...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Configuración de Impresoras</h1>
          <button
            onClick={closeModal}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <div className="mb-6 flex gap-3">
        <button
          onClick={handleDetect}
          disabled={detectingPrinters}
          className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white px-4 py-2 rounded font-semibold"
        >
          {detectingPrinters ? "Detectando..." : "🔍 Detectar Impresoras"}
        </button>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded font-semibold"
        >
          ➕ Agregar Manual
        </button>
      </div>

      {showAddForm && (
        <div className="bg-gray-100 p-6 rounded mb-6 border border-gray-300">
          <h2 className="text-lg font-bold mb-4">Agregar Impresora Manual</h2>
          <form onSubmit={handleAddCustom} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1">Nombre *</label>
              <input
                type="text"
                value={newPrinterForm.name}
                onChange={(e) =>
                  setNewPrinterForm({ ...newPrinterForm, name: e.target.value })
                }
                className="w-full border border-gray-300 rounded px-3 py-2"
                placeholder="Ej: Impresora 1"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">
                Nombre del Dispositivo *
              </label>
              <input
                type="text"
                value={newPrinterForm.deviceName}
                onChange={(e) =>
                  setNewPrinterForm({ ...newPrinterForm, deviceName: e.target.value })
                }
                className="w-full border border-gray-300 rounded px-3 py-2"
                placeholder="Ej: Canon LBP6000"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">Tamaño de Papel</label>
              <select
                value={newPrinterForm.paperSize}
                onChange={(e) =>
                  setNewPrinterForm({
                    ...newPrinterForm,
                    paperSize: e.target.value as "58mm" | "80mm" | "A4"
                  })
                }
                className="w-full border border-gray-300 rounded px-3 py-2"
              >
                <option value="80mm">80mm</option>
                <option value="58mm">58mm</option>
                <option value="A4">A4</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">Descripción</label>
              <input
                type="text"
                value={newPrinterForm.description}
                onChange={(e) =>
                  setNewPrinterForm({ ...newPrinterForm, description: e.target.value })
                }
                className="w-full border border-gray-300 rounded px-3 py-2"
                placeholder="Ej: Ticket point"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white px-4 py-2 rounded font-semibold"
              >
                {submitting ? "Guardando..." : "Guardar"}
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded font-semibold"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {showDetectionModal && (
        <div className="bg-blue-50 p-6 rounded mb-6 border border-blue-300">
          <h2 className="text-lg font-bold mb-4">Impresoras Detectadas</h2>
          {detectedPrinters.length === 0 ? (
            <p className="text-gray-600">No se detectaron impresoras nuevas</p>
          ) : (
            <div className="space-y-3">
              {detectedPrinters.map((printer) => (
                <div
                  key={printer.deviceName}
                  className="flex items-center justify-between bg-white p-4 rounded border border-gray-200"
                >
                  <div>
                    <p className="font-semibold text-gray-800">{printer.name}</p>
                    <p className="text-sm text-gray-600">{printer.deviceName}</p>
                  </div>
                  <button
                    onClick={() => handleAddDetected(printer)}
                    disabled={submitting}
                    className="bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white px-4 py-2 rounded font-semibold"
                  >
                    Agregar
                  </button>
                </div>
              ))}
            </div>
          )}
          <button
            onClick={() => setShowDetectionModal(false)}
            className="mt-4 bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded font-semibold"
          >
            Cerrar
          </button>
        </div>
      )}

      <div>
        <h2 className="text-xl font-bold mb-4">Impresoras Registradas ({printers.length})</h2>

        {printers.length === 0 ? (
          <div className="text-center py-8 bg-gray-100 rounded border border-gray-300">
            <p className="text-gray-600">
              No hay impresoras registradas. Detecta o agrega una manualmente.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {printers.map((printer) => (
              <div
                key={printer.id}
                className={`p-4 rounded border ${
                  printer.isDefault
                    ? "bg-blue-50 border-blue-300"
                    : "bg-white border-gray-300"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-800">{printer.name}</h3>
                      {printer.isDefault && (
                        <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded">
                          ⭐ Predeterminada
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">
                      {printer.deviceName} • {printer.paperSize}
                    </p>
                    {printer.description && (
                      <p className="text-sm text-gray-500 mt-1">{printer.description}</p>
                    )}
                  </div>

                  <div className="flex gap-2 ml-4">
                    {!printer.isDefault && (
                      <button
                        onClick={() => handleSetDefault(printer.id)}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm font-semibold"
                      >
                        Usar
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(printer.id)}
                      className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm font-semibold"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};

export default PrinterSettings;
