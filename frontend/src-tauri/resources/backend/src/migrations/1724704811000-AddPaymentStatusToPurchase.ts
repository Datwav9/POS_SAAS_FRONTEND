import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddPaymentStatusToPurchase1724704811000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      "purchases",
      new TableColumn({
        name: "dueDate",
        type: "date",
        isNullable: true
      })
    );

    await queryRunner.addColumn(
      "purchases",
      new TableColumn({
        name: "paymentStatus",
        type: "enum",
        enum: ["pending", "paid", "overdue"],
        default: "'pending'"
      })
    );

    // Actualizar las fechas de vencimiento existentes: 30 días a partir de la fecha de compra
    await queryRunner.query(
      `UPDATE "purchases" SET "dueDate" = "purchaseDate" + INTERVAL '30 days' WHERE "dueDate" IS NULL`
    );

    // Hacer la columna NOT NULL después de rellenarla
    await queryRunner.query(
      `ALTER TABLE "purchases" ALTER COLUMN "dueDate" SET NOT NULL`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn("purchases", "paymentStatus");
    await queryRunner.dropColumn("purchases", "dueDate");
  }
}

