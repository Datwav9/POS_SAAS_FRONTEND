"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddMarginPercentageToProduct1787402000000 = void 0;
class AddMarginPercentageToProduct1787402000000 {
    name = "AddMarginPercentageToProduct1787402000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "products" ADD "marginPercentage" numeric(5,2) DEFAULT 35`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "marginPercentage"`);
    }
}
exports.AddMarginPercentageToProduct1787402000000 = AddMarginPercentageToProduct1787402000000;
