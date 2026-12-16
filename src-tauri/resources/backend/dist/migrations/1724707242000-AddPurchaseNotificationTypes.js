"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddPurchaseNotificationTypes1724707242000 = void 0;
class AddPurchaseNotificationTypes1724707242000 {
    async up(queryRunner) {
        // Agregar los nuevos valores al enum de type
        await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum" ADD VALUE 'purchase_due'`);
        await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum" ADD VALUE 'purchase_overdue'`);
    }
    async down(queryRunner) {
        // PostgreSQL no permite remover valores de un enum directamente
        // Por lo que no implementamos el down
    }
}
exports.AddPurchaseNotificationTypes1724707242000 = AddPurchaseNotificationTypes1724707242000;
