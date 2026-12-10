import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { Expense } from "../entities/Expense";
import { ExpenseCategory } from "../entities/ExpenseCategory";

const expenseRepo = AppDataSource.getRepository(Expense);
const categoryRepo = AppDataSource.getRepository(ExpenseCategory);

// Obtener todos los gastos
export const getExpenses = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, categoryId, status } = req.query;
    
    let query = expenseRepo.createQueryBuilder("expense")
      .leftJoinAndSelect("expense.category", "category")
      .leftJoinAndSelect("expense.user", "user")
      .orderBy("expense.expenseDate", "DESC");
    
    if (startDate && typeof startDate === 'string') {
      query = query.andWhere("expense.expenseDate >= :startDate", { startDate });
    }
    if (endDate && typeof endDate === 'string') {
      query = query.andWhere("expense.expenseDate <= :endDate", { endDate });
    }
    if (categoryId && categoryId !== 'all') {
      query = query.andWhere("expense.categoryId = :categoryId", { categoryId });
    }
    if (status && status !== 'all') {
      query = query.andWhere("expense.status = :status", { status });
    }
    
    const expenses = await query.getMany();
    res.json(expenses);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener gastos" });
  }
};

// Crear gasto
export const createExpense = async (req: Request, res: Response) => {
  try {
    const { description, categoryId, amount, expenseDate, paymentMethod, provider, notes } = req.body;
    const userId = (req as any).user?.id;
    
    if (!description) {
      return res.status(400).json({ message: "La descripción es requerida" });
    }
    
    if (!categoryId) {
      return res.status(400).json({ message: "La categoría es requerida" });
    }
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "El monto debe ser mayor a 0" });
    }
    
    // Verificar categoría
    const category = await categoryRepo.findOne({ where: { id: categoryId } });
    if (!category) {
      return res.status(404).json({ message: "Categoría no encontrada" });
    }
    
    const expense = expenseRepo.create({
      description,
      categoryId,
      amount,
      expenseDate: expenseDate || new Date(),
      paymentMethod: paymentMethod || 'cash',
      status: 'paid',
      provider,
      notes,
      userId
    });
    
    await expenseRepo.save(expense);
    
    const savedExpense = await expenseRepo.findOne({
      where: { id: expense.id },
      relations: ["category", "user"]
    });
    
    res.status(201).json(savedExpense);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear gasto" });
  }
};

// Actualizar gasto
export const updateExpense = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID inválido" });
    }
    
    const expense = await expenseRepo.findOne({ where: { id } });
    
    if (!expense) {
      return res.status(404).json({ message: "Gasto no encontrado" });
    }
    
    expenseRepo.merge(expense, req.body);
    const updated = await expenseRepo.save(expense);
    
    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al actualizar gasto" });
  }
};

// Eliminar gasto
export const deleteExpense = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID inválido" });
    }
    
    const expense = await expenseRepo.findOne({ where: { id } });
    
    if (!expense) {
      return res.status(404).json({ message: "Gasto no encontrado" });
    }
    
    await expenseRepo.remove(expense);
    res.json({ message: "Gasto eliminado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al eliminar gasto" });
  }
};

// Reporte de gastos
export const getExpenseReport = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    
    let query = expenseRepo.createQueryBuilder("expense")
      .leftJoinAndSelect("expense.category", "category")
      .where("expense.status = :status", { status: "paid" });
    
    if (startDate && typeof startDate === 'string') {
      query = query.andWhere("expense.expenseDate >= :startDate", { startDate });
    }
    if (endDate && typeof endDate === 'string') {
      query = query.andWhere("expense.expenseDate <= :endDate", { endDate });
    }
    
    const expenses = await query.getMany();
    
    const totalExpenses = expenses.length;
    const totalAmount = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    
    // Gastos por categoría
    const expensesByCategory: { [key: string]: { category: string; count: number; amount: number } } = {};
    for (const expense of expenses) {
      const categoryName = expense.category?.name || "Sin categoría";
      if (!expensesByCategory[categoryName]) {
        expensesByCategory[categoryName] = { category: categoryName, count: 0, amount: 0 };
      }
      expensesByCategory[categoryName].count++;
      expensesByCategory[categoryName].amount += Number(expense.amount);
    }
    
    res.json({
      summary: {
        totalExpenses,
        totalAmount: Math.round(totalAmount * 100) / 100
      },
      expensesByCategory: Object.values(expensesByCategory),
      expenses
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al generar reporte" });
  }
};