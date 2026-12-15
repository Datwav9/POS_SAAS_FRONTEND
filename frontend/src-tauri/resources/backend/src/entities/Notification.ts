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

export type NotificationType = 'stock' | 'credit' | 'sale' | 'system' | 'payment' | 'purchase_due' | 'purchase_overdue';
export type NotificationPriority = 'low' | 'medium' | 'high';

@Entity("notifications")
export class Notification {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  title: string;

  @Column({ type: "text" })
  message: string;

  @Column({ type: "varchar", default: "system" })
  type: NotificationType;

  @Column({ type: "varchar", default: "medium" })
  priority: NotificationPriority;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "userId" })
  user: User | null;

  @Column({ nullable: true })
  userId: string | null;

  @Column({ default: false })
  isRead: boolean;

  @Column({ type: "simple-json", nullable: true })
  metadata: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}