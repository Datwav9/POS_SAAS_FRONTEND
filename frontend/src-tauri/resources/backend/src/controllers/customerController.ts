import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { Customer } from "../entities/Customer";
import { Sale } from "../entities/Sale";

const customerRepo = AppDataSource.getRepository(Customer);
const saleRepo = AppDataSource.getRepository(Sale);

// Obtener todos los clientes
export const getCustomers = async (req: Request, res: Response) => {
  try {
    const { search } = req.query;
    
    let query = customerRepo.createQueryBuilder("customer");
    query = query.where("customer.isActive = :isActive", { isActive: true });
    
    if (search && typeof search === 'string') {
      query = query.andWhere(
        "customer.name LIKE :search OR customer.lastName LIKE :search OR customer.email LIKE :search OR customer.phone LIKE :search",
        { search: `%${search}%` }
      );
    }
    
    const customers = await query
      .orderBy("customer.createdAt", "DESC")
      .getMany();
    
    res.json(customers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener clientes" });
  }
};

// Obtener cliente por ID
export const getCustomerById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID invÃ¡lido" });
    }
    
    const customer = await customerRepo.findOne({
      where: { id },
      relations: ["sales"]
    });
    
    if (!customer) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }
    
    // Obtener estadÃ­sticas del cliente
    const sales = await saleRepo.find({
      where: { 
        customerId: id,
        status: "completed" 
      }
    });
    
    const totalPurchases = sales.length;
    const totalSpent = sales.reduce((sum, sale) => sum + Number(sale.total), 0);
    
    res.json({
      ...customer,
      stats: {
        totalPurchases,
        totalSpent: Math.round(totalSpent * 100) / 100,
        availableCredit: customer.creditLimit - customer.currentCredit
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener cliente" });
  }
};

// Crear cliente
export const createCustomer = async (req: Request, res: Response) => {
  try {
    const { email, phone, customerNumber } = req.body;
    
    // Verificar email Ãºnico
    if (email) {
      const existingEmail = await customerRepo.findOne({ where: { email } });
      if (existingEmail) {
        return res.status(400).json({ message: "Ya existe un cliente con este email" });
      }
    }
    
    // Verificar telÃ©fono Ãºnico
    if (phone) {
      const existingPhone = await customerRepo.findOne({ where: { phone } });
      if (existingPhone) {
        return res.status(400).json({ message: "Ya existe un cliente con este telÃ©fono" });
      }
    }

    if (customerNumber) {
      const existingCustomerNumber = await customerRepo.findOne({ where: { customerNumber } });
      if (existingCustomerNumber) {
        return res.status(400).json({ message: "Ya existe un cliente con este nÃºmero de cliente" });
      }
    }
    
    const customer = customerRepo.create(req.body);
    await customerRepo.save(customer);
    
    res.status(201).json(customer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear cliente" });
  }
};

// Actualizar cliente
export const updateCustomer = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID invÃ¡lido" });
    }
    
    const customer = await customerRepo.findOne({ where: { id } });
    
    if (!customer) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }
    
    // Verificar email Ãºnico
    if (req.body.email && req.body.email !== customer.email) {
      const existingEmail = await customerRepo.findOne({ where: { email: req.body.email } });
      if (existingEmail) {
        return res.status(400).json({ message: "Ya existe otro cliente con este email" });
      }
    }
    
    // Verificar telÃ©fono Ãºnico
    if (req.body.phone && req.body.phone !== customer.phone) {
      const existingPhone = await customerRepo.findOne({ where: { phone: req.body.phone } });
      if (existingPhone) {
        return res.status(400).json({ message: "Ya existe otro cliente con este telÃ©fono" });
      }
    }

    if (req.body.customerNumber && req.body.customerNumber !== customer.customerNumber) {
      const existingCustomerNumber = await customerRepo.findOne({ where: { customerNumber: req.body.customerNumber } });
      if (existingCustomerNumber) {
        return res.status(400).json({ message: "Ya existe otro cliente con este nÃºmero de cliente" });
      }
    }
    
    customerRepo.merge(customer, req.body);
    const updated = await customerRepo.save(customer);
    
    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al actualizar cliente" });
  }
};

// Eliminar cliente (soft delete)
export const deleteCustomer = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID invÃ¡lido" });
    }
    
    const result = await customerRepo.update(id, { isActive: false });

    if (!result.affected) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }

    res.json({ message: "Cliente desactivado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al desactivar cliente" });
  }
};

export const reactivateCustomer = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID invÃ¡lido" });
    }

    const result = await customerRepo.update(id, { isActive: true });

    if (!result.affected) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }

    res.json({ message: "Cliente reactivado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al reactivar cliente" });
  }
};

export const getInactiveCustomers = async (req: Request, res: Response) => {
  try {
    const customers = await customerRepo.find({
      where: { isActive: false },
      order: { createdAt: "DESC" }
    });

    res.json(customers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching inactive customers" });
  }
};

// Obtener historial de compras del cliente
export const getCustomerPurchaseHistory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID invÃ¡lido" });
    }
    
    const sales = await saleRepo.find({
      where: { 
        customerId: id,
        status: "completed" 
      },
      relations: ["items", "user"],
      order: { createdAt: "DESC" }
    });
    
    res.json(sales);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener historial" });
  }
};
