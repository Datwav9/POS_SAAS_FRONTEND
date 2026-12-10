import { MigrationInterface, QueryRunner, Table } from "typeorm";

export class CreateTicketConfigurationTable1787294000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: "ticket_configurations",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            default: "gen_random_uuid()"
          },
          {
            name: "logo",
            type: "text",
            isNullable: true
          },
          {
            name: "companyName",
            type: "varchar",
            length: "255",
            isNullable: true
          },
          {
            name: "companyPhone",
            type: "varchar",
            length: "20",
            isNullable: true
          },
          {
            name: "companyEmail",
            type: "varchar",
            length: "255",
            isNullable: true
          },
          {
            name: "companyAddress",
            type: "text",
            isNullable: true
          },
          {
            name: "showTicketNumber",
            type: "boolean",
            default: true
          },
          {
            name: "showDate",
            type: "boolean",
            default: true
          },
          {
            name: "showCustomer",
            type: "boolean",
            default: true
          },
          {
            name: "showCustomerPhone",
            type: "boolean",
            default: false
          },
          {
            name: "showCustomerEmail",
            type: "boolean",
            default: false
          },
          {
            name: "showProductCode",
            type: "boolean",
            default: true
          },
          {
            name: "showProductDescription",
            type: "boolean",
            default: true
          },
          {
            name: "showQuantity",
            type: "boolean",
            default: true
          },
          {
            name: "showUnitPrice",
            type: "boolean",
            default: true
          },
          {
            name: "showSubtotal",
            type: "boolean",
            default: true
          },
          {
            name: "showTaxBreakdown",
            type: "boolean",
            default: true
          },
          {
            name: "showTotal",
            type: "boolean",
            default: true
          },
          {
            name: "showPaymentMethod",
            type: "boolean",
            default: true
          },
          {
            name: "footerNote",
            type: "text",
            isNullable: true
          },
          {
            name: "fieldOrder",
            type: "json",
            isNullable: true
          },
          {
            name: "primaryColor",
            type: "varchar",
            length: "50",
            default: "'#000000'"
          },
          {
            name: "backgroundColor",
            type: "varchar",
            length: "50",
            default: "'#FFFFFF'"
          },
          {
            name: "createdAt",
            type: "timestamp",
            default: "CURRENT_TIMESTAMP"
          },
          {
            name: "updatedAt",
            type: "timestamp",
            default: "CURRENT_TIMESTAMP"
          }
        ]
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("ticket_configurations");
  }
}
