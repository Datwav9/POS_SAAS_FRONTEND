import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCustomerNumberToCustomer1787401000000 implements MigrationInterface {
  name = "AddCustomerNumberToCustomer1787401000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "customers" ADD "customerNumber" character varying(50)`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "customers" DROP COLUMN "customerNumber"`
    );
  }
}
