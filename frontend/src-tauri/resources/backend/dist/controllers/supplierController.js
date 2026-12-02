"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteSupplier = exports.updateSupplier = exports.createSupplier = exports.getSupplierById = exports.getSuppliers = void 0;
const database_1 = require("../config/database");
const Supplier_1 = require("../entities/Supplier");
const supplierRepo = database_1.AppDataSource.getRepository(Supplier_1.Supplier);
// Obtener todos los proveedores
const getSuppliers = async (req, res) => {
    try {
        const { search, isActive } = req.query;
        let query = supplierRepo.createQueryBuilder("supplier");
        if (search && typeof search === 'string') {
            query = query.where("supplier.name LIKE :search OR supplier.contactName LIKE :search OR supplier.email LIKE :search OR supplier.phone LIKE :search", { search: `%${search}%` });
        }
        if (isActive !== undefined) {
            query = query.andWhere("supplier.isActive = :isActive", { isActive: isActive === 'true' });
        }
        const suppliers = await query
            .orderBy("supplier.name", "ASC")
            .getMany();
        res.json(suppliers);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener proveedores" });
    }
};
exports.getSuppliers = getSuppliers;
// Obtener proveedor por ID
const getSupplierById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID invÃ¡lido" });
        }
        const supplier = await supplierRepo.findOne({
            where: { id },
            relations: ["purchases"]
        });
        if (!supplier) {
            return res.status(404).json({ message: "Proveedor no encontrado" });
        }
        res.json(supplier);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener proveedor" });
    }
};
exports.getSupplierById = getSupplierById;
// Crear proveedor
const createSupplier = async (req, res) => {
    try {
        const { email, phone } = req.body;
        if (!req.body.name) {
            return res.status(400).json({ message: "El nombre es requerido" });
        }
        // Verificar email Ãºnico
        if (email) {
            const existingEmail = await supplierRepo.findOne({ where: { email } });
            if (existingEmail) {
                return res.status(400).json({ message: "Ya existe un proveedor con este email" });
            }
        }
        // Verificar telÃ©fono Ãºnico
        if (phone) {
            const existingPhone = await supplierRepo.findOne({ where: { phone } });
            if (existingPhone) {
                return res.status(400).json({ message: "Ya existe un proveedor con este telÃ©fono" });
            }
        }
        const supplier = supplierRepo.create(req.body);
        await supplierRepo.save(supplier);
        res.status(201).json(supplier);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al crear proveedor" });
    }
};
exports.createSupplier = createSupplier;
// Actualizar proveedor
const updateSupplier = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID invÃ¡lido" });
        }
        const supplier = await supplierRepo.findOne({ where: { id } });
        if (!supplier) {
            return res.status(404).json({ message: "Proveedor no encontrado" });
        }
        // Verificar email Ãºnico
        if (req.body.email && req.body.email !== supplier.email) {
            const existingEmail = await supplierRepo.findOne({ where: { email: req.body.email } });
            if (existingEmail) {
                return res.status(400).json({ message: "Ya existe otro proveedor con este email" });
            }
        }
        // Verificar telÃ©fono Ãºnico
        if (req.body.phone && req.body.phone !== supplier.phone) {
            const existingPhone = await supplierRepo.findOne({ where: { phone: req.body.phone } });
            if (existingPhone) {
                return res.status(400).json({ message: "Ya existe otro proveedor con este telÃ©fono" });
            }
        }
        supplierRepo.merge(supplier, req.body);
        const updated = await supplierRepo.save(supplier);
        res.json(updated);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al actualizar proveedor" });
    }
};
exports.updateSupplier = updateSupplier;
// Eliminar proveedor
const deleteSupplier = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID invÃ¡lido" });
        }
        const supplier = await supplierRepo.findOne({
            where: { id },
            relations: ["purchases"]
        });
        if (!supplier) {
            return res.status(404).json({ message: "Proveedor no encontrado" });
        }
        // Verificar si tiene compras asociadas
        if (supplier.purchases && supplier.purchases.length > 0) {
            return res.status(400).json({
                message: `No se puede eliminar el proveedor "${supplier.name}" porque tiene ${supplier.purchases.length} compras asociadas.`
            });
        }
        supplier.isActive = false;
        await supplierRepo.save(supplier);
        res.json({ message: "Proveedor desactivado correctamente" });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al eliminar proveedor" });
    }
};
exports.deleteSupplier = deleteSupplier;
