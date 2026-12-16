"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedUsers = void 0;
const User_1 = require("../../entities/User");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const seedUsers = async (userRepo) => {
    const users = [
        {
            email: "admin@example.com",
            password: await bcryptjs_1.default.hash("admin123", 10),
            fullName: "Administrador del Sistema",
            role: User_1.UserRole.ADMIN,
            isActive: true
        },
        {
            email: "gerente@example.com",
            password: await bcryptjs_1.default.hash("gerente123", 10),
            fullName: "Gerente General",
            role: User_1.UserRole.MANAGER,
            isActive: true
        },
        {
            email: "cajero@example.com",
            password: await bcryptjs_1.default.hash("cajero123", 10),
            fullName: "Cajero Principal",
            role: User_1.UserRole.CASHIER,
            isActive: true
        },
        {
            email: "cajero2@example.com",
            password: await bcryptjs_1.default.hash("cajero123", 10),
            fullName: "Cajero Secundario",
            role: User_1.UserRole.CASHIER,
            isActive: true
        }
    ];
    for (const userData of users) {
        const existingUser = await userRepo.findOne({ where: { email: userData.email } });
        if (!existingUser) {
            const user = userRepo.create(userData);
            await userRepo.save(user);
            console.log(`✅ Usuario creado: ${userData.email}`);
        }
        else {
            console.log(`⏭️ Usuario ya existe: ${userData.email}`);
        }
    }
};
exports.seedUsers = seedUsers;
