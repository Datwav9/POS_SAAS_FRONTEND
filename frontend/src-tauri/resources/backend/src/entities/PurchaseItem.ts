import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  ManyToOne,
  JoinColumn 
} from "typeorm";
import { Purchase } from "./Purchase";
import { Product } from "./Product";

@Entity("purchase_items")
export class PurchaseItem {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Purchase, purchase => purchase.items)
  @JoinColumn({ name: "purchaseId" })
  purchase: Purchase;

  @Column()
  purchaseId: string;

  @ManyToOne(() => Product)
  @JoinColumn({ name: "productId" })
  product: Product;

  @Column()
  productId: string;

  @Column()
  productName: string;

  @Column()
  quantity: number;

  @Column("decimal", { precision: 10, scale: 2 })
  unitCost: number;

  @Column("decimal", { precision: 10, scale: 2 })
  subtotal: number;

  @Column("decimal", { precision: 10, scale: 2 })
  tax: number;

  @Column("decimal", { precision: 10, scale: 2 })
  total: number;
}