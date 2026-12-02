import { useState, useEffect, useCallback } from "react";
import api from "../services/api";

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
      const response = await api.get("/printers");
      const data = response.data;
      setPrinters(data);
      
      // Obtener impresora predeterminada
      const defaultPrinter = data.find((p: Printer) => p.isDefault);
      if (defaultPrinter) {
        setSelectedPrinter(defaultPrinter);
      }
    } catch (err: any) {
      setError(err.message || "Error fetching printers");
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
      const response = await api.get("/printers/detect");
      return response.data;
    } catch (err: any) {
      setError(err.message || "Error detecting printers");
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
      const response = await api.post("/printers", printerData);
      const newPrinter = response.data;
      setPrinters([...printers, newPrinter]);
      return newPrinter;
    } catch (err: any) {
      setError(err.message || "Error saving printer");
      console.error("Error saving printer:", err);
      throw err;
    }
  }, [printers]);

  // Marcar impresora como predeterminada
  const setDefaultPrinter = useCallback(async (printerId: string) => {
    try {
      setError(null);
      const response = await api.put(`/printers/${printerId}/set-default`);
      const result = response.data;
      setSelectedPrinter(result.printer);
      
      // Actualizar lista de impresoras
      await fetchPrinters();
      
      return result.printer;
    } catch (err: any) {
      setError(err.message || "Error setting default printer");
      console.error("Error setting default printer:", err);
      throw err;
    }
  }, [fetchPrinters]);

  // Eliminar impresora
  const deletePrinter = useCallback(async (printerId: string) => {
    try {
      setError(null);
      await api.delete(`/printers/${printerId}`);
      setPrinters(printers.filter(p => p.id !== printerId));
      
      if (selectedPrinter?.id === printerId) {
        setSelectedPrinter(null);
      }
    } catch (err: any) {
      setError(err.message || "Error deleting printer");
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
