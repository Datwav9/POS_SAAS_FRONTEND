import { AppDataSource } from "../config/database";
import { User, UserRole } from "../entities/User";

async function seedUsers() {
  try {
    console.log("🔄 Iniciando seed de usuarios...");
    
    await AppDataSource.initialize();
    console.log("📦 Conexión a SQLite establecida");
    
    const userRepository = AppDataSource.getRepository(User);
    
    const users = [
      {
        email: "admin@example.com",
        password: "admin123", // ← SIN hashear
        fullName: "Administrador del Sistema",
        role: UserRole.ADMIN,
      },
      {
        email: "gerente@example.com",
        password: "gerente123", // ← SIN hashear
        fullName: "Gerente General",
        role: UserRole.MANAGER,
      },
      {
        email: "cajero@example.com",
        password: "cajero123", // ← SIN hashear
        fullName: "Cajero Principal",
        role: UserRole.CASHIER,
      },
      {
        email: "cajero2@example.com",
        password: "cajero123", // ← SIN hashear
        fullName: "Cajero Secundario",
        role: UserRole.CASHIER,
      }
    ];
    
    for (const userData of users) {
      const existingUser = await userRepository.findOne({ 
        where: { email: userData.email } 
      });
      
      if (!existingUser) {
        const user = userRepository.create({
          email: userData.email,
          password: userData.password, // Se hasheará automáticamente por @BeforeInsert
          fullName: userData.fullName,
          role: userData.role,
          isActive: true,
        });
        
        await userRepository.save(user);
        console.log(`✅ Usuario creado: ${userData.email} (${userData.role})`);
      } else {
        // Actualizar contraseña - también se hasheará automáticamente
        existingUser.password = userData.password;
        await userRepository.save(existingUser);
        console.log(`🔄 Contraseña actualizada para: ${userData.email}`);
      }
    }
    
    const allUsers = await userRepository.find();
    console.log("\n📊 Usuarios en la base de datos:");
    allUsers.forEach(user => {
      console.log(`   - ${user.email} | ${user.fullName} | ${user.role}`);
    });
    
    await AppDataSource.destroy();
    console.log("\n✅ Seed de usuarios completado!");
    
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

seedUsers();