import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { JuegoDinamica } from "./JuegoDinamica";
import { Usuario } from "./Usuario";

@Entity("historial_juegos")
export class HistorialJuego {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "juego_id", type: "int" })
  juegoId!: number;

  @ManyToOne(() => JuegoDinamica, (juego) => juego.historial, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "juego_id" })
  juego!: JuegoDinamica;

  @Column({ name: "jugador_id", type: "int" })
  jugadorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.historialJuegos, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "jugador_id" })
  jugador!: Usuario;

  @Column({ type: "boolean" })
  exito!: boolean;

  @Column({ name: "tokens_ganados", type: "int", default: 0 })
  tokensGanados!: number;

  @Column({ name: "detalles_partida", type: "text", nullable: true })
  detallesPartida!: string | null;

  @CreateDateColumn({ name: "jugado_en", type: "timestamp" })
  jugadoEn!: Date;
}
