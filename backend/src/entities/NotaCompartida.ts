import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Pareja } from "./Pareja";
import { Usuario } from "./Usuario";

@Entity("notas_compartidas")
export class NotaCompartida {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int" })
  parejaId!: number;

  @ManyToOne(() => Pareja, (pareja) => pareja.notasCompartidas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ name: "autor_id", type: "int" })
  autorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.notasCompartidas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "autor_id" })
  autor!: Usuario;

  @Column({ type: "varchar", length: 255 })
  titulo!: string;

  @Column({ type: "text" })
  contenido!: string;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @UpdateDateColumn({ name: "actualizado_en", type: "timestamp" })
  actualizadoEn!: Date;
}
