import { Request, Response } from "express";
import { PrinterService } from "../services/printerService";

export const getPrinters = async (req: Request, res: Response) => {
  try {
    const printers = await PrinterService.getAllPrinters();
    res.json(printers);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getDefaultPrinter = async (req: Request, res: Response) => {
  try {
    const printer = await PrinterService.getDefaultPrinter();
    res.json(printer || { message: "No hay impresora predeterminada" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getPrinterById = async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const printer = await PrinterService.getPrinterById(id);
    
    if (!printer) {
      return res.status(404).json({ error: "Impresora no encontrada" });
    }
    
    res.json(printer);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const detectPrinters = async (req: Request, res: Response) => {
  try {
    const detectedPrinters = await PrinterService.detectSystemPrinters();
    res.json(detectedPrinters);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const savePrinter = async (req: Request, res: Response) => {
  try {
    const { name, deviceName, paperSize, description } = req.body;
    
    if (!name || !deviceName) {
      return res.status(400).json({ error: "name y deviceName son requeridos" });
    }
    
    const printer = await PrinterService.savePrinter({
      name,
      deviceName,
      paperSize,
      description
    });
    
    res.status(201).json(printer);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updatePrinter = async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { name, paperSize, description } = req.body;
    
    await PrinterService.updatePrinter(id, {
      name,
      paperSize,
      description
    });
    
    const updated = await PrinterService.getPrinterById(id);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const setDefaultPrinter = async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    
    await PrinterService.setDefaultPrinter(id);
    const updated = await PrinterService.getPrinterById(id);
    
    res.json({ message: "Impresora predeterminada actualizada", printer: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deletePrinter = async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    
    await PrinterService.deletePrinter(id);
    res.json({ message: "Impresora eliminada correctamente" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
