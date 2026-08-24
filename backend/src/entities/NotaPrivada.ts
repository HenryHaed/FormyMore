import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Usuario } from "./Usuario";

@Entity("notas_privadas")
export class NotaPrivada {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "usuario_id", type: "int" })
  usuarioId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.notasPrivadas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "usuario_id" })
  usuario!: Usuario;

  @Column({ type: "varchar", length: 255 })
  titulo!: string;

  @Column({ type: "text" })
  contenido!: string;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @UpdateDateColumn({ name: "actualizado_en", type: "timestamp" })
  actualizadoEn!: Date;
}
