import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn,
  ManyToOne,
  JoinColumn 
} from "typeorm";
import { User } from "./User";

export type DrawerStatus = 'open' | 'closed' | 'suspended';

@Entity("cash_drawers")
export class CashDrawer {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: "userId" })
  user: User;

  @Column()
  userId: string;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  initialAmount: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  expectedAmount: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  actualAmount: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  difference: number;

  @Column({ type: "varchar", default: "open" })
  status: DrawerStatus;

  @Column({ type: "datetime" })
  openedAt: Date;

  @Column({ type: "datetime", nullable: true })
  closedAt: Date;

  @Column({ type: "simple-json", nullable: true })
  notes: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}