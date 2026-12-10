import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  CreateDateColumn, 
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  ManyToMany,
  JoinTable
} from "typeorm";
import { Category } from "./Category";
import { Supplier } from "./Supplier";

@Entity("products")
export class Product {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true, unique: true })
  barcode: string;

  @Column("decimal", { precision: 10, scale: 2 })
  price: number;

  @Column("decimal", { precision: 10, scale: 2, default: 0 })
  cost: number;

  @Column("numeric", { precision: 5, scale: 2, default: 35 })
  marginPercentage: number;

  @Column("int", { default: 0 })
  stock: number;

  @Column("int", { default: 10 })
  reorderLevel: number;

  @ManyToOne(() => Category, { nullable: true })
  @JoinColumn({ name: "categoryId" })
  category: Category | null;

  @Column({ nullable: true })
  categoryId: string | null;

  @ManyToMany(() => Supplier, supplier => supplier.products)
  @JoinTable({
    name: "product_suppliers",
    joinColumn: { name: "productId", referencedColumnName: "id" },
    inverseJoinColumn: { name: "supplierId", referencedColumnName: "id" }
  })
  suppliers: Supplier[];

  @Column({ nullable: true })
  partNumber: string;

  @Column({ nullable: true })
  brand: string;

  @Column({ type: "date", nullable: true })
  expiryDate: Date;

  @Column({ default: false })
  requiresExpiry: boolean;

  @Column("decimal", { precision: 5, scale: 2, default: 16.00 })
  taxRate: number;

  @Column({ nullable: true })
  imageUrl: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}