import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn,
  OneToMany 
} from "typeorm";
import { Sale } from "./Sale";
import { Payment } from "./Payment";

@Entity("customers")
export class Customer {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column("varchar", { length: 50, nullable: true })
  customerNumber: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({ unique: true, nullable: true })
  email: string;

  @Column({ unique: true, nullable: true })
  phone: string;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  rfc: string;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  creditLimit: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  currentCredit: number;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: "text", nullable: true })
  notes: string;

  @OneToMany(() => Sale, sale => sale.customer)
  sales: Sale[];

  @OneToMany(() => Payment, payment => payment.customer)
  payments: Payment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}