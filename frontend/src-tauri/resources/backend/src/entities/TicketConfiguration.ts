import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";

@Entity("ticket_configurations")
export class TicketConfiguration {
  @PrimaryColumn("uuid")
  id: string;

  @Column("text", { nullable: true })
  logo: string; // Base64 encoded image

  @Column("varchar", { length: 255, nullable: true })
  companyName: string;

  @Column("varchar", { length: 20, nullable: true })
  companyPhone: string;

  @Column("varchar", { length: 255, nullable: true })
  companyEmail: string;

  @Column("text", { nullable: true })
  companyAddress: string;

  @Column("varchar", { length: 13, nullable: true })
  companyRfc: string;

  @Column("boolean", { default: true })
  showTicketNumber: boolean;

  @Column("boolean", { default: true })
  showDate: boolean;

  @Column("boolean", { default: true })
  showCustomer: boolean;

  @Column("boolean", { default: true })
  showCustomerPhone: boolean;

  @Column("boolean", { default: true })
  showCustomerEmail: boolean;

  @Column("boolean", { default: true })
  showProductCode: boolean;

  @Column("boolean", { default: true })
  showProductDescription: boolean;

  @Column("boolean", { default: true })
  showQuantity: boolean;

  @Column("boolean", { default: true })
  showUnitPrice: boolean;

  @Column("boolean", { default: true })
  showSubtotal: boolean;

  @Column("boolean", { default: true })
  showTaxBreakdown: boolean;

  @Column("boolean", { default: true })
  showTotal: boolean;

  @Column("boolean", { default: true })
  showPaymentMethod: boolean;

  @Column("text", { nullable: true })
  footerNote: string;

  @Column("simple-json", { nullable: true })
  fieldOrder: string[]; // Array of field names in order: ["productName", "quantity", "price", "subtotal", ...]

  @Column("varchar", { length: 50, default: "#000000" })
  primaryColor: string;

  @Column("varchar", { length: 50, default: "#FFFFFF" })
  backgroundColor: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
