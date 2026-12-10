import { AppDataSource } from "../config/database";
import { User, UserRole } from "../entities/User";
import bcrypt from "bcryptjs";

async function resetTestUser() {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }

    const userRepo = AppDataSource.getRepository(User);

    // Eliminar usuario existente si existe
    await userRepo.delete({ email: "admin@pos.local" });
    console.log("🗑️  Usuario anterior eliminado");

    // Crear usuario nuevo
    const user = userRepo.create({
      email: "admin@pos.local",
      password: "admin123", // No hasheamos aquí, el @BeforeInsert lo hace
      fullName: "Admin User",
      role: UserRole.ADMIN,
      isActive: true
    });

    await userRepo.save(user);
    console.log("✅ Usuario de prueba recreado exitosamente");
    console.log("   Email: admin@pos.local");
    console.log("   Contraseña: admin123");
    console.log("   Rol: admin");
    console.log("   ID:", user.id);

  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

resetTestUser();
