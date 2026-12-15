import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  ManyToOne, 
  OneToMany,
  JoinColumn 
} from "typeorm";
import { User } from "./User";
import { SaleItem } from "./SaleItem";
import { Customer } from "./Customer";
import { Payment } from "./Payment";

export type PaymentMethod = "cash" | "card" | "transfer" | "credit";
export type SaleStatus = "completed" | "cancelled" | "refunded" | "pending";

@Entity("sales")
export class Sale {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  ticketNumber: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: "userId" })
  user: User;

  @Column()
  userId: string;

  @ManyToOne(() => Customer, { nullable: true })
  @JoinColumn({ name: "customerId" })
  customer: Customer | null;

  @Column({ nullable: true })
  customerId: string;

  @OneToMany(() => SaleItem, item => item.sale, { cascade: true })
  items: SaleItem[];

  @OneToMany(() => Payment, payment => payment.sale)
  payments: Payment[];

  @Column("decimal", { precision: 10, scale: 2 })
  subtotal: number;

  @Column("decimal", { precision: 10, scale: 2 })
  tax: number;

  @Column("decimal", { precision: 10, scale: 2 })
  total: number;

  @Column({ type: "varchar", default: "cash" })
  paymentMethod: PaymentMethod;

  @Column({ type: "varchar", default: "completed" })
  status: SaleStatus;

  @Column({ type: "simple-json", nullable: true })
  paymentDetails: any;

  @CreateDateColumn()
  createdAt: Date;
}