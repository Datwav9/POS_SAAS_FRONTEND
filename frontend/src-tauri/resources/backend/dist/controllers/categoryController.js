"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCategory = exports.updateCategory = exports.createCategory = exports.getCategoryById = exports.getCategories = void 0;
const database_1 = require("../config/database");
const Category_1 = require("../entities/Category");
const categoryRepo = database_1.AppDataSource.getRepository(Category_1.Category);
// Obtener todas las categorías
const getCategories = async (req, res) => {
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
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener categorías" });
    }
};
exports.getCategories = getCategories;
// Obtener categoría por ID
const getCategoryById = async (req, res) => {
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
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener categoría" });
    }
};
exports.getCategoryById = getCategoryById;
// Crear categoría
const createCategory = async (req, res) => {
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
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al actualizar categoría" });
    }
};
exports.updateCategory = updateCategory;
// Eliminar categoría (soft delete)
const deleteCategory = async (req, res) => {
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
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al eliminar categoría" });
    }
};
exports.deleteCategory = deleteCategory;
