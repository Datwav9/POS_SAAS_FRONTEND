import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class RenameProductFields1724707631000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Renombrar columna 'size' a 'partNumber'
    await queryRunner.renameColumn("products", "size", "partNumber");

    // Renombrar columna 'color' a 'brand'
    await queryRunner.renameColumn("products", "color", "brand");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revertir cambios
    await queryRunner.renameColumn("products", "brand", "color");
    await queryRunner.renameColumn("products", "partNumber", "size");
  }
}
