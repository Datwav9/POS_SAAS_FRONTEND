"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCategory = exports.updateCategory = exports.createCategory = exports.getCategories = void 0;
const database_1 = require("../config/database");
const ExpenseCategory_1 = require("../entities/ExpenseCategory");
const categoryRepo = database_1.AppDataSource.getRepository(ExpenseCategory_1.ExpenseCategory);
// Obtener todas las categorías
const getCategories = async (req, res) => {
    try {
        const categories = await categoryRepo.find({
            where: { isActive: true },
            order: { name: "ASC" }
        });
        res.json(categories);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener categorías" });
    }
};
exports.getCategories = getCategories;
// Crear categoría
const createCategory = async (req, res) => {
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
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al crear categoría" });
    }
};
exports.createCategory = createCategory;
// Actualizar categoría
const updateCategory = async (req, res) => {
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
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al actualizar categoría" });
    }
};
exports.updateCategory = updateCategory;
// Eliminar categoría
const deleteCategory = async (req, res) => {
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
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al eliminar categoría" });
    }
};
exports.deleteCategory = deleteCategory;
