"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RenameProductFields1724707631000 = void 0;
class RenameProductFields1724707631000 {
    async up(queryRunner) {
        // Renombrar columna 'size' a 'partNumber'
        await queryRunner.renameColumn("products", "size", "partNumber");
        // Renombrar columna 'color' a 'brand'
        await queryRunner.renameColumn("products", "color", "brand");
    }
    async down(queryRunner) {
        // Revertir cambios
        await queryRunner.renameColumn("products", "brand", "color");
        await queryRunner.renameColumn("products", "partNumber", "size");
    }
}
exports.RenameProductFields1724707631000 = RenameProductFields1724707631000;
