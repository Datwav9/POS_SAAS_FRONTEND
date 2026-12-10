import { User, UserRole } from "../../entities/User";
import bcrypt from "bcryptjs";

export const seedUsers = async (userRepo: any) => {
  const users = [
    {
      email: "admin@example.com",
      password: await bcrypt.hash("admin123", 10),
      fullName: "Administrador del Sistema",
      role: UserRole.ADMIN,
      isActive: true
    },
    {
      email: "gerente@example.com",
      password: await bcrypt.hash("gerente123", 10),
      fullName: "Gerente General",
      role: UserRole.MANAGER,
      isActive: true
    },
    {
      email: "cajero@example.com",
      password: await bcrypt.hash("cajero123", 10),
      fullName: "Cajero Principal",
      role: UserRole.CASHIER,
      isActive: true
    },
    {
      email: "cajero2@example.com",
      password: await bcrypt.hash("cajero123", 10),
      fullName: "Cajero Secundario",
      role: UserRole.CASHIER,
      isActive: true
    }
  ];

  for (const userData of users) {
    const existingUser = await userRepo.findOne({ where: { email: userData.email } });
    if (!existingUser) {
      const user = userRepo.create(userData);
      await userRepo.save(user);
      console.log(`✅ Usuario creado: ${userData.email}`);
    } else {
      console.log(`⏭️ Usuario ya existe: ${userData.email}`);
    }
  }
};