import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Usuario } from "./Usuario";

@Entity("transacciones_tokens")
export class TransaccionToken {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "emisor_id", type: "int" })
  emisorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.transaccionesEmitidas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "emisor_id" })
  emisor!: Usuario;

  @Column({ name: "receptor_id", type: "int" })
  receptorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.transaccionesRecibidas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "receptor_id" })
  receptor!: Usuario;

  @Column({ type: "int" })
  cantidad!: number;

  @Column({ name: "tipo_transaccion", type: "varchar", length: 100 })
  tipoTransaccion!: string;

  @Column({ type: "varchar", length: 500 })
  descripcion!: string;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;
}
