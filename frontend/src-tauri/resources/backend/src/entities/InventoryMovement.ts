import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn
} from "typeorm";
import { Product } from "./Product";
import { User } from "./User";

@Entity("inventory_movements")
export class InventoryMovement {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Product)
  @JoinColumn({ name: "productId" })
  product: Product;

  @Column()
  productId: string;

  @Column()
  type: "entry" | "exit" | "adjustment"; // entry: ingreso, exit: venta/salida, adjustment: ajuste

  @Column("int")
  quantity: number; // Cantidad positiva o negativa

  @Column({ nullable: true })
  reference: string; // Número de compra, ticket de venta, etc.

  @Column({ nullable: true, type: "text" })
  notes: string; // Notas adicionales

  @Column("int")
  previousStock: number; // Stock antes del movimiento

  @Column("int")
  newStock: number; // Stock después del movimiento

  @ManyToOne(() => User)
  @JoinColumn({ name: "userId" })
  user: User;

  @Column()
  userId: string;

  @CreateDateColumn()
  createdAt: Date;
}
