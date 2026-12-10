import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn 
} from "typeorm";
import { Supplier } from "./Supplier";
import { User } from "./User";
import { PurchaseItem } from "./PurchaseItem";

export type PurchaseStatus = 'pending' | 'shipped' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'overdue';

@Entity("purchases")
export class Purchase {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  purchaseNumber: string;

  @ManyToOne(() => Supplier)
  @JoinColumn({ name: "supplierId" })
  supplier: Supplier;

  @Column()
  supplierId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: "userId" })
  user: User;

  @Column()
  userId: string;

  @OneToMany(() => PurchaseItem, item => item.purchase, { cascade: true })
  items: PurchaseItem[];

  @Column("decimal", { precision: 10, scale: 2 })
  subtotal: number;

  @Column("decimal", { precision: 10, scale: 2 })
  tax: number;

  @Column("decimal", { precision: 10, scale: 2 })
  total: number;

  @Column({ type: "varchar", default: "pending" })
  status: PurchaseStatus;

  @Column({ type: "date" })
  purchaseDate: Date;

  @Column({ type: "date" })
  dueDate: Date;

  @Column({ type: "varchar", default: "pending" })
  paymentStatus: PaymentStatus;

  @Column({ nullable: true })
  invoiceNumber: string;

  @Column({ type: "text", nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}