import React, { useState } from "react";
import { PrinterSelector } from "../components/PrinterSelector";

interface Printer {
  id: string;
  name: string;
  deviceName: string;
  isDefault: boolean;
  paperSize: "58mm" | "80mm" | "A4";
}

/**
 * Hook para manejar la selección de impresora antes de imprimir
 * Retorna un componente selector y una función para mostrar el modal
 */
export const usePrinterDialog = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [onConfirm, setOnConfirm] = useState<
    ((printer: Printer | null) => void) | null
  >(null);

  const showPrinterSelector = (callback: (printer: Printer | null) => void) => {
    setOnConfirm(() => callback);
    setIsOpen(true);
  };

  const handleClose = (printer: Printer | null) => {
    setIsOpen(false);
    if (onConfirm) {
      onConfirm(printer);
    }
  };

  const PrinterDialogComponent = () => (
    <PrinterSelector
      isOpen={isOpen}
      onClose={handleClose}
      title="Seleccionar Impresora"
      description="Elige la impresora donde deseas imprimir"
    />
  );

  return {
    PrinterDialog: PrinterDialogComponent,
    showPrinterSelector,
    isOpen
  };
};

/**
 * Función auxiliar para imprimir un documento con selección de impresora
 * Se usa en funciones que necesiten seleccionar impresora antes de imprimir
 */
export const printWithPrinterSelection = async (
  printContent: string,
  selectedPrinter: Printer | null,
  documentType: "ticket" | "order" | "invoice"
): Promise<void> => {
  if (!selectedPrinter) {
    throw new Error("No printer selected");
  }

  console.log(`Printing ${documentType} to printer: ${selectedPrinter.name}`);
  console.log(`Device: ${selectedPrinter.deviceName}`);
  console.log(`Paper size: ${selectedPrinter.paperSize}`);
};

/**
 * Obtener estilos CSS según el tamaño de papel
 */
export const getPaperSizeStyles = (paperSize: "58mm" | "80mm" | "A4"): string => {
  switch (paperSize) {
    case "58mm":
      return `
        @page { size: 58mm auto; margin: 0; }
        body { width: 58mm; }
      `;
    case "80mm":
      return `
        @page { size: 80mm auto; margin: 0; }
        body { width: 80mm; }
      `;
    case "A4":
      return `
        @page { size: A4; margin: 1cm; }
        body { width: 100%; }
      `;
    default:
      return "";
  }
};

/**
 * Hook para integrar PrinterSelector en funciones de impresión
 */
export const usePrintWithPrinter = () => {
  const { PrinterDialog, showPrinterSelector } = usePrinterDialog();

  return {
    PrinterDialog,
    showPrinter: showPrinterSelector
  };
};
