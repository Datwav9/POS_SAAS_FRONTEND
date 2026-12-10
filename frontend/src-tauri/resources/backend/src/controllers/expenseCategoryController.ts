import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { ExpenseCategory } from "../entities/ExpenseCategory";

const categoryRepo = AppDataSource.getRepository(ExpenseCategory);

// Obtener todas las categorías
export const getCategories = async (req: Request, res: Response) => {
  try {
    const categories = await categoryRepo.find({
      where: { isActive: true },
      order: { name: "ASC" }
    });
    res.json(categories);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener categorías" });
  }
};

// Crear categoría
export const createCategory = async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: "El nombre es requerido" });
    }
    
    const existing = await categoryRepo.findOne({ where: { name } });
    if (existing) {
      return res.status(400).json({ message: "Ya existe una categoría con este nombre" });
    }
    
    const category = categoryRepo.create(req.body);
    await categoryRepo.save(category);
    
    res.status(201).json(category);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear categoría" });
  }
};

// Actualizar categoría
export const updateCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID inválido" });
    }
    
    const category = await categoryRepo.findOne({ where: { id } });
    
    if (!category) {
      return res.status(404).json({ message: "Categoría no encontrada" });
    }
    
    categoryRepo.merge(category, req.body);
    const updated = await categoryRepo.save(category);
    
    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al actualizar categoría" });
  }
};

// Eliminar categoría
export const deleteCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID inválido" });
    }
    
    const category = await categoryRepo.findOne({ 
      where: { id },
      relations: ["expenses"]
    });
    
    if (!category) {
      return res.status(404).json({ message: "Categoría no encontrada" });
    }
    
    if (category.expenses && category.expenses.length > 0) {
      return res.status(400).json({ 
        message: `No se puede eliminar la categoría "${category.name}" porque tiene ${category.expenses.length} gastos asociados.` 
      });
    }
    
    category.isActive = false;
    await categoryRepo.save(category);
    
    res.json({ message: "Categoría desactivada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al eliminar categoría" });
  }
};