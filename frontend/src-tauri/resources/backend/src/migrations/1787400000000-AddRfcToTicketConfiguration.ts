import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRfcToTicketConfiguration1787400000000 implements MigrationInterface {
  name = "AddRfcToTicketConfiguration1787400000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ticket_configurations" ADD "companyRfc" character varying(13)`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ticket_configurations" DROP COLUMN "companyRfc"`
    );
  }
}
