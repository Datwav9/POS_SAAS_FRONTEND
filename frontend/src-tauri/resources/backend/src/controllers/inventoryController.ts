import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { Product } from "../entities/Product";
import { InventoryMovement } from "../entities/InventoryMovement";

/**
 * Buscar producto por barcode, nombre o nÃºmero de parte
 */
export const searchProduct = async (req: Request, res: Response) => {
  try {
    const { query } = req.query;

    if (!query || typeof query !== "string") {
      return res.status(400).json({ message: "Query parameter required" });
    }

    const productRepository = AppDataSource.getRepository(Product);

    const products = await productRepository
      .createQueryBuilder("product")
      .leftJoinAndSelect("product.category", "category")
      .where(
        "product.barcode LIKE :query OR product.name LIKE :query OR product.partNumber LIKE :query",
        { query: `%${query}%` }
      )
      .andWhere("product.isActive = :active", { active: true })
      .limit(10)
      .getMany();

    res.json(products);
  } catch (error) {
    console.error("Error searching product:", error);
    res.status(500).json({ message: "Error searching product" });
  }
};

/**
 * Ingresar stock a un producto
 */
export const addStock = async (req: Request, res: Response) => {
  try {
    const { productId, quantity, reference, notes } = req.body;
    const userId = (req as any).user?.id;

    if (!productId || !quantity || quantity <= 0) {
      return res.status(400).json({ 
        message: "productId and quantity (> 0) are required" 
      });
    }

    const productRepository = AppDataSource.getRepository(Product);
    const movementRepository = AppDataSource.getRepository(InventoryMovement);

    // Buscar producto
    const product = await productRepository.findOne({
      where: { id: productId }
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const previousStock = product.stock;
    const newStock = previousStock + quantity;

    // Actualizar stock del producto
    product.stock = newStock;
    await productRepository.save(product);

    // Registrar movimiento
    const movement = movementRepository.create({
      product,
      productId,
      type: "entry",
      quantity,
      reference: reference || null,
      notes: notes || null,
      previousStock,
      newStock,
      userId
    });

    await movementRepository.save(movement);

    res.json({
      message: "Stock added successfully",
      product: {
        id: product.id,
        name: product.name,
        barcode: product.barcode,
        previousStock,
        quantity,
        newStock
      },
      movement
    });
  } catch (error) {
    console.error("Error adding stock:", error);
    res.status(500).json({ message: "Error adding stock" });
  }
};

/**
 * Obtener historial de movimientos de inventario
 */
export const getMovements = async (req: Request, res: Response) => {
  try {
    const { productId, limit = 20, offset = 0 } = req.query;

    const movementRepository = AppDataSource.getRepository(InventoryMovement);

    let query = movementRepository
      .createQueryBuilder("movement")
      .leftJoinAndSelect("movement.product", "product")
      .leftJoinAndSelect("movement.user", "user")
      .orderBy("movement.createdAt", "DESC");

    if (productId && typeof productId === "string") {
      query = query.where("movement.productId = :productId", { productId });
    }

    const [movements, total] = await query
      .skip(Number(offset))
      .take(Number(limit))
      .getManyAndCount();

    res.json({
      movements,
      total,
      limit: Number(limit),
      offset: Number(offset)
    });
  } catch (error) {
    console.error("Error getting movements:", error);
    res.status(500).json({ message: "Error getting movements" });
  }
};

/**
 * Obtener resumen de stock por producto
 */
export const getStockSummary = async (req: Request, res: Response) => {
  try {
    const productRepository = AppDataSource.getRepository(Product);

    const products = await productRepository
      .createQueryBuilder("product")
      .leftJoinAndSelect("product.category", "category")
      .where("product.isActive = :active", { active: true })
      .orderBy("product.stock", "ASC") // Mostrar primero los de bajo stock
      .getMany();

    const summary = products.map(p => ({
      id: p.id,
      name: p.name,
      barcode: p.barcode,
      partNumber: p.partNumber,
      stock: p.stock,
      price: p.price,
      category: p.category?.name || "Sin categorÃ­a",
      lowStock: p.stock <= 10 // Flag para productos con bajo stock
    }));

    res.json(summary);
  } catch (error) {
    console.error("Error getting stock summary:", error);
    res.status(500).json({ message: "Error getting stock summary" });
  }
};

