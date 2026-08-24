import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Pareja } from "./Pareja";
import { Usuario } from "./Usuario";
import { HistorialJuego } from "./HistorialJuego";

@Entity("juegos_dinamicas")
export class JuegoDinamica {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int" })
  parejaId!: number;

  @ManyToOne(() => Pareja, (pareja) => pareja.juegos, { onDelete: "CASCADE" })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ name: "creador_id", type: "int", nullable: true })
  creadorId!: number | null;

  @ManyToOne(() => Usuario, (usuario) => usuario.juegosCreados, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "creador_id" })
  creador!: Usuario | null;

  @Column({ name: "destinatario_id", type: "int" })
  destinatarioId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.juegosRecibidos, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "destinatario_id" })
  destinatario!: Usuario;

  @Column({ type: "varchar", length: 255 })
  titulo!: string;

  @Column({ type: "text" })
  descripcion!: string;

  @Column({ name: "tipo_juego", type: "varchar", length: 100 })
  tipoJuego!: string;

  @Column({ name: "recompensa_tokens", type: "int", default: 1 })
  recompensaTokens!: number;

  @Column({ type: "varchar", length: 50, default: "activo" })
  estado!: string;

  @Column({ name: "respuesta_o_evidencia", type: "text", nullable: true })
  respuestaOEvidencia!: string | null;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @Column({ name: "completado_en", type: "timestamp", nullable: true })
  completadoEn!: Date | null;

  @OneToMany(() => HistorialJuego, (historial) => historial.juego)
  historial!: HistorialJuego[];
}
