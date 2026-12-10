import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMarginPercentageToProduct1787402000000 implements MigrationInterface {
  name = "AddMarginPercentageToProduct1787402000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" ADD "marginPercentage" numeric(5,2) DEFAULT 35`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" DROP COLUMN "marginPercentage"`
    );
  }
}
