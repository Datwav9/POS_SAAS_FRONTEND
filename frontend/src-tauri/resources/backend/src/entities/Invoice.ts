import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn,
  ManyToOne,
  JoinColumn 
} from "typeorm";
import { Sale } from "./Sale";
import { Customer } from "./Customer";

export type InvoiceStatus = 'pending' | 'issued' | 'cancelled' | 'error';

@Entity("invoices")
export class Invoice {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  uuid: string; // UUID del CFDI

  @Column({ unique: true })
  folio: string; // Folio asignado por el PAC

  @Column()
  serie: string; // Serie de facturación

  @Column()
  invoiceNumber: string; // Número de factura (serie + folio)

  @ManyToOne(() => Sale)
  @JoinColumn({ name: "saleId" })
  sale: Sale;

  @Column()
  saleId: string;

  @ManyToOne(() => Customer)
  @JoinColumn({ name: "customerId" })
  customer: Customer;

  @Column()
  customerId: string;

  @Column("decimal", { precision: 10, scale: 2 })
  subtotal: number;

  @Column("decimal", { precision: 10, scale: 2 })
  tax: number;

  @Column("decimal", { precision: 10, scale: 2 })
  total: number;

  @Column({ nullable: true })
  paymentMethod: string; // Forma de pago según SAT

  @Column({ nullable: true })
  paymentMethodCode: string; // Código de forma de pago

  @Column({ nullable: true })
  usageCode: string; // Código de uso de CFDI

  @Column({ type: "text", nullable: true })
  xmlContent: string; // Contenido del XML

  @Column({ type: "text", nullable: true })
  pdfContent: string; // Contenido del PDF (base64)

  @Column({ type: "varchar", default: "pending" })
  status: InvoiceStatus;

  @Column({ nullable: true })
  errorMessage: string;

  @Column({ nullable: true })
  cancellationUUID: string; // UUID de cancelación

  @CreateDateColumn()
  issuedAt: Date; // Fecha de emisión

  @Column({ nullable: true })
  cancelledAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}