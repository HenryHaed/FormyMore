import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Usuario } from "./Usuario";

@Entity("solicitudes_multimedia")
export class SolicitudMultimedia {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "solicitante_id", type: "int" })
  solicitanteId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.solicitudesEnviadas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "solicitante_id" })
  solicitante!: Usuario;

  @Column({ name: "asignado_id", type: "int" })
  asignadoId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.solicitudesAsignadas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "asignado_id" })
  asignado!: Usuario;

  @Column({ type: "varchar", length: 500 })
  descripcion!: string;

  @Column({ name: "recompensa_tokens", type: "int", default: 1 })
  recompensaTokens!: number;

  @Column({ type: "varchar", length: 50, default: "pendiente" })
  estado!: string;

  @Column({ name: "url_multimedia", type: "varchar", length: 500, nullable: true })
  urlMultimedia!: string | null;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @Column({ name: "cumplido_en", type: "timestamp", nullable: true })
  cumplidoEn!: Date | null;
}
