import { AppDataSource } from "../config/database";
import { User, UserRole } from "../entities/User";
import bcrypt from "bcryptjs";

async function seedTestUser() {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }

    const userRepo = AppDataSource.getRepository(User);

    // Verificar si el usuario ya existe
    const existingUser = await userRepo.findOne({
      where: { email: "admin@pos.local" }
    });

    if (existingUser) {
      console.log("✅ Usuario de prueba ya existe");
      return;
    }

    // Crear usuario de prueba
    const hashedPassword = await bcrypt.hash("admin123", 10);
    
    const user = userRepo.create({
      email: "admin@pos.local",
      password: hashedPassword,
      fullName: "Admin User",
      role: UserRole.ADMIN,
      isActive: true
    });

    await userRepo.save(user);
    console.log("✅ Usuario de prueba creado exitosamente");
    console.log("   Email: admin@pos.local");
    console.log("   Contraseña: admin123");
    console.log("   ID:", user.id);

  } catch (error) {
    console.error("❌ Error al crear usuario de prueba:", error);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

seedTestUser();
