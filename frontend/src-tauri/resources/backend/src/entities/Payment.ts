import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn,
  ManyToOne,
  JoinColumn
} from "typeorm";
import { Customer } from "./Customer";
import { Sale } from "./Sale";

@Entity("payments")
export class Payment {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Customer, customer => customer.payments)
  @JoinColumn({ name: "customerId" })
  customer: Customer;

  @Column()
  customerId: string;

  @ManyToOne(() => Sale, sale => sale.payments, { nullable: true })
  @JoinColumn({ name: "saleId" })
  sale: Sale | null;

  @Column({ nullable: true })
  saleId: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  amount: number;

  @Column({ type: "varchar", default: "cash" })
  paymentMethod: "cash" | "card" | "transfer" | "check";

  @Column({ type: "text", nullable: true })
  notes: string;

  @Column({ type: "varchar", default: "completed" })
  status: "pending" | "completed" | "cancelled";

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
