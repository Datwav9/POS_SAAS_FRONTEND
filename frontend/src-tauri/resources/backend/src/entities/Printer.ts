import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";

@Entity("printers")
export class Printer {
  @PrimaryColumn("varchar")
  id: string;

  @Column("varchar", { length: 255 })
  name: string;

  @Column("varchar", { length: 255 })
  deviceName: string;

  @Column("boolean", { default: false })
  isDefault: boolean;

  @Column("varchar", { length: 50, default: "80mm" })
  paperSize: "58mm" | "80mm" | "A4";

  @Column("text", { nullable: true })
  description?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
