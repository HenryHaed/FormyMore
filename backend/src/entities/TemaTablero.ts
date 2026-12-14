import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Pareja } from "./Pareja";
import { Usuario } from "./Usuario";

@Entity("temas_tablero")
export class TemaTablero {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int" })
  parejaId!: number;

  @ManyToOne(() => Pareja, { onDelete: "CASCADE" })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ name: "creador_id", type: "int" })
  creadorId!: number;

  @ManyToOne(() => Usuario, { onDelete: "CASCADE" })
  @JoinColumn({ name: "creador_id" })
  creador!: Usuario;

  @Column({ type: "varchar", length: 255 })
  titulo!: string;

  @Column({ type: "text", nullable: true })
  detalle!: string | null;

  /** pendiente | hablado */
  @Column({ type: "varchar", length: 20, default: "pendiente" })
  estado!: string;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;
}
