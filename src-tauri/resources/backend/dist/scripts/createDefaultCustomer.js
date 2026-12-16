"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const Customer_1 = require("../entities/Customer");
async function createDefaultCustomer() {
    try {
        await database_1.AppDataSource.initialize();
        const customerRepo = database_1.AppDataSource.getRepository(Customer_1.Customer);
        // Verificar si ya existe el cliente "Mostrador"
        let defaultCustomer = await customerRepo.findOne({
            where: { email: "mostrador@pos.com" }
        });
        if (!defaultCustomer) {
            defaultCustomer = customerRepo.create({
                name: "Mostrador",
                lastName: "",
                email: "mostrador@pos.com",
                phone: "",
                address: "",
                rfc: "XAXX010101000",
                creditLimit: 0,
                currentCredit: 0,
                isActive: true,
                notes: "Cliente por defecto para ventas de mostrador"
            });
            await customerRepo.save(defaultCustomer);
            console.log("✅ Cliente 'Mostrador' creado exitosamente");
        }
        else {
            console.log("ℹ️ Cliente 'Mostrador' ya existe");
        }
        await database_1.AppDataSource.destroy();
    }
    catch (error) {
        console.error("❌ Error al crear cliente por defecto:", error);
    }
}
createDefaultCustomer();
