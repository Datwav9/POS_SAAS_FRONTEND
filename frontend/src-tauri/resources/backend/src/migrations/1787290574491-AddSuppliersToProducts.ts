import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSuppliersToProducts1787290574491 implements MigrationInterface {
    name = 'AddSuppliersToProducts1787290574491'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "product_suppliers" ("productId" uuid NOT NULL, "supplierId" uuid NOT NULL, CONSTRAINT "PK_e2f566d422a8b503841c4d1d5e8" PRIMARY KEY ("productId", "supplierId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_e61e7c3154bbf93be6480f86e1" ON "product_suppliers" ("productId") `);
        await queryRunner.query(`CREATE INDEX "IDX_24565cd85eadd13f60e2897522" ON "product_suppliers" ("supplierId") `);
        await queryRunner.query(`ALTER TABLE "product_suppliers" ADD CONSTRAINT "FK_e61e7c3154bbf93be6480f86e1a" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "product_suppliers" ADD CONSTRAINT "FK_24565cd85eadd13f60e28975222" FOREIGN KEY ("supplierId") REFERENCES "suppliers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_suppliers" DROP CONSTRAINT "FK_24565cd85eadd13f60e28975222"`);
        await queryRunner.query(`ALTER TABLE "product_suppliers" DROP CONSTRAINT "FK_e61e7c3154bbf93be6480f86e1a"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_24565cd85eadd13f60e2897522"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e61e7c3154bbf93be6480f86e1"`);
        await queryRunner.query(`DROP TABLE "product_suppliers"`);
    }

}
