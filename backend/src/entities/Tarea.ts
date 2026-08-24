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

@Entity("tareas")
export class Tarea {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int" })
  parejaId!: number;

  @ManyToOne(() => Pareja, (pareja) => pareja.tareas, { onDelete: "CASCADE" })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ name: "creador_id", type: "int" })
  creadorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.tareasCreadas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "creador_id" })
  creador!: Usuario;

  @Column({ name: "asignado_a_id", type: "int" })
  asignadoAId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.tareasAsignadas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "asignado_a_id" })
  asignadoA!: Usuario;

  @Column({ type: "varchar", length: 255 })
  titulo!: string;

  @Column({ type: "text", nullable: true })
  descripcion!: string | null;

  @Column({ name: "recompensa_tokens", type: "int", default: 0 })
  recompensaTokens!: number;

  @Column({ type: "boolean", default: false })
  completada!: boolean;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @Column({ name: "completado_en", type: "timestamp", nullable: true })
  completadoEn!: Date | null;
}
