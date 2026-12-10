import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn,
  ManyToOne,
  JoinColumn 
} from "typeorm";
import { ExpenseCategory } from "./ExpenseCategory";
import { User } from "./User";

export type PaymentMethod = 'cash' | 'card' | 'transfer';
export type ExpenseStatus = 'pending' | 'paid' | 'cancelled';

@Entity("expenses")
export class Expense {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  description: string;

  @ManyToOne(() => ExpenseCategory)
  @JoinColumn({ name: "categoryId" })
  category: ExpenseCategory;

  @Column()
  categoryId: string;

  @Column("decimal", { precision: 10, scale: 2 })
  amount: number;

  @Column({ type: "date" })
  expenseDate: Date;

  @Column({ type: "varchar", default: "cash" })
  paymentMethod: PaymentMethod;

  @Column({ type: "varchar", default: "pending" })
  status: ExpenseStatus;

  @Column({ nullable: true })
  receipt: string;

  @Column({ nullable: true })
  provider: string;

  @Column({ type: "text", nullable: true })
  notes: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: "userId" })
  user: User;

  @Column()
  userId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}