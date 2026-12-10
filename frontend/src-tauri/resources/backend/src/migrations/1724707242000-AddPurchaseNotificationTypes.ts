import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPurchaseNotificationTypes1724707242000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Agregar los nuevos valores al enum de type
    await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum" ADD VALUE 'purchase_due'`);
    await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum" ADD VALUE 'purchase_overdue'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL no permite remover valores de un enum directamente
    // Por lo que no implementamos el down
  }
}
