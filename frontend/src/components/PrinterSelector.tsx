import React, { useState } from "react";
import { useSelectedPrinter } from "../hooks/useSelectedPrinter";

interface PrinterSelectorProps {
  isOpen: boolean;
  onClose: (printer: any | null) => void;
  onSelect?: (printer: any) => Promise<void> | void;
  title?: string;
  description?: string;
  documentType?: string;
  documentNumber?: string;
}

export const PrinterSelector: React.FC<PrinterSelectorProps> = ({
  isOpen,
  onClose,
  onSelect,
  title = "Seleccionar Impresora",
  description = "Elige la impresora donde deseas imprimir"
}) => {
  const { printers, selectedPrinter } = useSelectedPrinter();
  const [chosenPrinter, setChosenPrinter] = useState(selectedPrinter);
  const [rememberChoice, setRememberChoice] = useState(false);

  const handlePrint = async () => {
    if (chosenPrinter && rememberChoice) {
      // Marcar como predeterminada
      try {
        await fetch(`/api/printers/${chosenPrinter.id}/set-default`, {
          method: "PUT"
        });
      } catch (err) {
        console.error("Error setting default printer:", err);
      }
    }
    
    // Si hay callback onSelect, llamarlo
    if (onSelect && chosenPrinter) {
      await onSelect(chosenPrinter);
    } else {
      onClose(chosenPrinter);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full">
        <h2 className="text-xl font-bold mb-2">{title}</h2>
        <p className="text-gray-600 mb-4">{description}</p>

        {printers.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-4">No hay impresoras registradas</p>
            <button
              onClick={() => onClose(null)}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
              {printers.map((printer) => (
                <label
                  key={printer.id}
                  className={`flex items-center p-3 border rounded cursor-pointer transition ${
                    chosenPrinter?.id === printer.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-300 hover:border-gray-400"
                  }`}
                >
                  <input
                    type="radio"
                    name="printer"
                    checked={chosenPrinter?.id === printer.id}
                    onChange={() => setChosenPrinter(printer)}
                    className="mr-3"
                  />
                  <div className="flex-1">
                    <p className="font-semibold text-gray-800">{printer.name}</p>
                    <p className="text-sm text-gray-600">
                      {printer.deviceName} • {printer.paperSize}
                    </p>
                    {printer.isDefault && (
                      <p className="text-xs text-blue-600 font-medium">
                        ⭐ Predeterminada
                      </p>
                    )}
                  </div>
                </label>
              ))}
            </div>

            <div className="mb-4 p-3 bg-gray-100 rounded">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberChoice}
                  onChange={(e) => setRememberChoice(e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700">
                  Recordar esta selección
                </span>
              </label>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => onClose(null)}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded font-semibold"
              >
                Cancelar
              </button>
              <button
                onClick={handlePrint}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded font-semibold"
              >
                Imprimir
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
