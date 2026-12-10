import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { Category } from "../entities/Category";

const categoryRepo = AppDataSource.getRepository(Category);

// Obtener todas las categorías
export const getCategories = async (req: Request, res: Response) => {
  try {
    const { isActive } = req.query;
    
    let query = categoryRepo.createQueryBuilder("category");
    
    if (isActive !== undefined) {
      query = query.where("category.isActive = :isActive", { isActive: isActive === 'true' });
    }
    
    const categories = await query
      .orderBy("category.name", "ASC")
      .getMany();
    
    res.json(categories);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener categorías" });
  }
};

// Obtener categoría por ID
export const getCategoryById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID inválido" });
    }
    
    const category = await categoryRepo.findOne({ 
      where: { id },
      relations: ["products"]
    });
    
    if (!category) {
      return res.status(404).json({ message: "Categoría no encontrada" });
    }
    
    res.json(category);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener categoría" });
  }
};

// Crear categoría
export const createCategory = async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: "El nombre es requerido" });
    }
    
    // Verificar si ya existe
    const existingCategory = await categoryRepo.findOne({ where: { name } });
    if (existingCategory) {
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
    
    // Verificar nombre duplicado
    if (req.body.name && req.body.name !== category.name) {
      const existingCategory = await categoryRepo.findOne({ where: { name: req.body.name } });
      if (existingCategory) {
        return res.status(400).json({ message: "Ya existe otra categoría con este nombre" });
      }
    }
    
    categoryRepo.merge(category, req.body);
    const updated = await categoryRepo.save(category);
    
    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al actualizar categoría" });
  }
};

// Eliminar categoría (soft delete)
export const deleteCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID inválido" });
    }
    
    const category = await categoryRepo.findOne({ 
      where: { id },
      relations: ["products"]
    });
    
    if (!category) {
      return res.status(404).json({ message: "Categoría no encontrada" });
    }
    
    // Verificar si tiene productos asociados
    if (category.products && category.products.length > 0) {
      return res.status(400).json({ 
        message: `No se puede eliminar la categoría "${category.name}" porque tiene ${category.products.length} productos asociados. Primero reasigna o elimina esos productos.` 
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