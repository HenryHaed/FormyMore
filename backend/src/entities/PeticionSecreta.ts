import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Usuario } from "./Usuario";

@Entity("peticiones_secretas")
export class PeticionSecreta {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "creador_id", type: "int" })
  creadorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.peticionesCreadas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "creador_id" })
  creador!: Usuario;

  @Column({ name: "destinatario_id", type: "int" })
  destinatarioId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.peticionesRecibidas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "destinatario_id" })
  destinatario!: Usuario;

  @Column({ type: "varchar", length: 255 })
  titulo!: string;

  @Column({ name: "contenido_oculto", type: "text" })
  contenidoOculto!: string;

  @Column({ name: "costo_tokens", type: "int", default: 1 })
  costoTokens!: number;

  @Column({ name: "esta_desbloqueado", type: "boolean", default: false })
  estaDesbloqueado!: boolean;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @Column({ name: "desbloqueado_en", type: "timestamp", nullable: true })
  desbloqueadoEn!: Date | null;
}
