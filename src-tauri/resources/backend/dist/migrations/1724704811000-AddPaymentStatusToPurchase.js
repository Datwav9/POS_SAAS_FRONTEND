"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddPaymentStatusToPurchase1724704811000 = void 0;
const typeorm_1 = require("typeorm");
class AddPaymentStatusToPurchase1724704811000 {
    async up(queryRunner) {
        await queryRunner.addColumn("purchases", new typeorm_1.TableColumn({
            name: "dueDate",
            type: "date",
            isNullable: true
        }));
        await queryRunner.addColumn("purchases", new typeorm_1.TableColumn({
            name: "paymentStatus",
            type: "enum",
            enum: ["pending", "paid", "overdue"],
            default: "'pending'"
        }));
        // Actualizar las fechas de vencimiento existentes: 30 días a partir de la fecha de compra
        await queryRunner.query(`UPDATE "purchases" SET "dueDate" = "purchaseDate" + INTERVAL '30 days' WHERE "dueDate" IS NULL`);
        // Hacer la columna NOT NULL después de rellenarla
        await queryRunner.query(`ALTER TABLE "purchases" ALTER COLUMN "dueDate" SET NOT NULL`);
    }
    async down(queryRunner) {
        await queryRunner.dropColumn("purchases", "paymentStatus");
        await queryRunner.dropColumn("purchases", "dueDate");
    }
}
exports.AddPaymentStatusToPurchase1724704811000 = AddPaymentStatusToPurchase1724704811000;
