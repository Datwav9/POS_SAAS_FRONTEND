import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/database";
import { User } from "../entities/User";

// Obtener todos los usuarios
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const userRepo = AppDataSource.getRepository(User);
    const users = await userRepo.find({
      select: ["id", "email", "fullName", "role", "createdAt", "updatedAt"]
    });

    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener usuarios" });
  }
};

// Crear usuario
export const createUser = async (req: Request, res: Response) => {
  try {
    const { email, password, fullName, role } = req.body;

    if (!email || !password || !fullName || !role) {
      return res.status(400).json({ message: "Faltan campos requeridos" });
    }

    const userRepo = AppDataSource.getRepository(User);

    // Verificar si el usuario ya existe
    const existingUser = await userRepo.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: "El email ya está registrado" });
    }

    // Validar rol
    const validRoles = ["admin", "gerente", "vendedor"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: "Rol inválido" });
    }

    // Crear nuevo usuario
    const user = userRepo.create({
      email,
      password,
      fullName,
      role
    });

    await userRepo.save(user);

    res.status(201).json({
      message: "Usuario creado correctamente",
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear usuario" });
  }
};

// Actualizar usuario
export const updateUser = async (req: Request, res: Response) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];
    const { email, fullName, role } = req.body;

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { id } as any });

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    // Validar rol
    const validRoles = ["admin", "gerente", "vendedor"];
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({ message: "Rol inválido" });
    }

    // Verificar si el email ya existe (si cambió)
    if (email && email !== user.email) {
      const existingUser = await userRepo.findOne({ where: { email } as any });
      if (existingUser) {
        return res.status(400).json({ message: "El email ya está registrado" });
      }
      user.email = email;
    }

    if (fullName) user.fullName = fullName;
    if (role) user.role = role;

    await userRepo.save(user);

    res.json({
      message: "Usuario actualizado correctamente",
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al actualizar usuario" });
  }
};

// Eliminar usuario
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];

    if (!id) {
      return res.status(400).json({ message: "ID de usuario no proporcionado" });
    }

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { id } as any });

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    // No permitir eliminar el último admin
    if (user.role === "admin") {
      const adminCount = await userRepo.count({ where: { role: "admin" } as any });
      if (adminCount <= 1) {
        return res.status(400).json({ 
          message: "No se puede eliminar el último administrador del sistema" 
        });
      }
    }

    await userRepo.remove(user);

    console.log(`🗑️ Usuario eliminado: ${user.email}`);
    res.json({ 
      success: true,
      message: "Usuario eliminado correctamente" 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ 
      success: false,
      message: "Error al eliminar usuario" 
    });
  }
};

// Cambiar contraseña
export const changePassword = async (req: Request, res: Response) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];
    const { newPassword } = req.body;

    if (!newPassword) {
      return res.status(400).json({ message: "La nueva contraseña es requerida" });
    }

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { id } as any });

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    user.password = newPassword;
    await userRepo.save(user);

    res.json({ message: "Contraseña actualizada correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al cambiar contraseña" });
  }
};
