import { useState, useEffect, useCallback } from "react";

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

export const useSelectedPrinter = () => {
  const [selectedPrinter, setSelectedPrinter] = useState<Printer | null>(null);
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Obtener todas las impresoras
  const fetchPrinters = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/printers");
      const data = await response.json();
      setPrinters(data);
      
      // Obtener impresora predeterminada
      const defaultPrinter = data.find((p: Printer) => p.isDefault);
      if (defaultPrinter) {
        setSelectedPrinter(defaultPrinter);
      }
    } catch (err: any) {
      setError(err.message);
      console.error("Error fetching printers:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Detectar impresoras del sistema
  const detectPrinters = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/printers/detect");
      const detected = await response.json();
      return detected;
    } catch (err: any) {
      setError(err.message);
      console.error("Error detecting printers:", err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Guardar/registrar una impresora
  const savePrinter = useCallback(async (printerData: {
    name: string;
    deviceName: string;
    paperSize?: "58mm" | "80mm" | "A4";
    description?: string;
  }) => {
    try {
      setError(null);
      const response = await fetch("/api/printers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(printerData)
      });
      const newPrinter = await response.json();
      setPrinters([...printers, newPrinter]);
      return newPrinter;
    } catch (err: any) {
      setError(err.message);
      console.error("Error saving printer:", err);
      throw err;
    }
  }, [printers]);

  // Marcar impresora como predeterminada
  const setDefaultPrinter = useCallback(async (printerId: string) => {
    try {
      setError(null);
      const response = await fetch(`/api/printers/${printerId}/set-default`, {
        method: "PUT"
      });
      const result = await response.json();
      setSelectedPrinter(result.printer);
      
      // Actualizar lista de impresoras
      await fetchPrinters();
      
      return result.printer;
    } catch (err: any) {
      setError(err.message);
      console.error("Error setting default printer:", err);
      throw err;
    }
  }, [fetchPrinters]);

  // Eliminar impresora
  const deletePrinter = useCallback(async (printerId: string) => {
    try {
      setError(null);
      await fetch(`/api/printers/${printerId}`, {
        method: "DELETE"
      });
      setPrinters(printers.filter(p => p.id !== printerId));
      
      if (selectedPrinter?.id === printerId) {
        setSelectedPrinter(null);
      }
    } catch (err: any) {
      setError(err.message);
      console.error("Error deleting printer:", err);
      throw err;
    }
  }, [printers, selectedPrinter]);

  // Cargar impresoras al montar el componente
  useEffect(() => {
    fetchPrinters();
  }, [fetchPrinters]);

  return {
    selectedPrinter,
    setSelectedPrinter,
    printers,
    loading,
    error,
    fetchPrinters,
    detectPrinters,
    savePrinter,
    setDefaultPrinter,
    deletePrinter
  };
};
