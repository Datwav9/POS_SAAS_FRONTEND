import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  ManyToOne,
  JoinColumn 
} from "typeorm";
import { Sale } from "./Sale";
import { Product } from "./Product";

@Entity("sale_items")
export class SaleItem {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Sale, sale => sale.items)
  @JoinColumn({ name: "saleId" })
  sale: Sale;

  @Column()
  saleId: string;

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
  unitPrice: number;

  @Column("decimal", { precision: 10, scale: 2 })
  subtotal: number;

  @Column("decimal", { precision: 10, scale: 2 })
  tax: number;

  @Column("decimal", { precision: 10, scale: 2 })
  total: number;
}