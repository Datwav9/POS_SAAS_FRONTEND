"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateInventoryMovementTable1787300000000 = void 0;
class CreateInventoryMovementTable1787300000000 {
    name = "CreateInventoryMovementTable1787300000000";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE "inventory_movements" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "productId" uuid NOT NULL, "type" character varying(20) NOT NULL, "quantity" integer NOT NULL, "reference" character varying(255), "notes" text, "previousStock" integer NOT NULL, "newStock" integer NOT NULL, "userId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_d7597827c1dcffae889db3ab873" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "inventory_movements" ADD CONSTRAINT "FK_05715a7ea47e49653f164c0dd8c" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "inventory_movements" ADD CONSTRAINT "FK_7fd6b141c027be66629d76f26b7" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "inventory_movements" DROP CONSTRAINT "FK_7fd6b141c027be66629d76f26b7"`);
        await queryRunner.query(`ALTER TABLE "inventory_movements" DROP CONSTRAINT "FK_05715a7ea47e49653f164c0dd8c"`);
        await queryRunner.query(`DROP TABLE "inventory_movements"`);
    }
}
exports.CreateInventoryMovementTable1787300000000 = CreateInventoryMovementTable1787300000000;
