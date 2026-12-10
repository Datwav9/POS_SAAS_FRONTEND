import { AppDataSource } from "../config/database";
import { Customer } from "../entities/Customer";

async function createDefaultCustomer() {
  try {
    await AppDataSource.initialize();
    const customerRepo = AppDataSource.getRepository(Customer);
    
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
    } else {
      console.log("ℹ️ Cliente 'Mostrador' ya existe");
    }
    
    await AppDataSource.destroy();
  } catch (error) {
    console.error("❌ Error al crear cliente por defecto:", error);
  }
}

createDefaultCustomer();