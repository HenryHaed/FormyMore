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
import { TransaccionToken } from "./TransaccionToken";
import { PeticionSecreta } from "./PeticionSecreta";
import { MensajeChat } from "./MensajeChat";
import { Pregunta } from "./Pregunta";
import { Tarea } from "./Tarea";
import { SolicitudMultimedia } from "./SolicitudMultimedia";
import { Foto } from "./Foto";
import { Playlist } from "./Playlist";
import { JuegoDinamica } from "./JuegoDinamica";
import { HistorialJuego } from "./HistorialJuego";
import { CitaSalida } from "./CitaSalida";
import { NotaPrivada } from "./NotaPrivada";
import { NotaCompartida } from "./NotaCompartida";

@Entity("usuarios")
export class Usuario {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int" })
  parejaId!: number;

  @ManyToOne(() => Pareja, (pareja) => pareja.usuarios, { onDelete: "CASCADE" })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ type: "varchar", length: 255 })
  nombre!: string;

  @Column({ type: "varchar", length: 255, unique: true })
  correo!: string;

  @Column({ name: "contrasena_hash", type: "varchar", length: 255 })
  contrasenaHash!: string;

  /** AES vault for authorized recovery only. Never expose in logs. */
  @Column({ name: "contrasena_vault", type: "text", nullable: true })
  contrasenaVault!: string | null;

  @Column({ name: "saldo_tokens", type: "int", default: 0 })
  saldoTokens!: number;

  @Column({ name: "super_tokens", type: "int", default: 0 })
  superTokens!: number;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @OneToMany(() => TransaccionToken, (t) => t.emisor)
  transaccionesEmitidas!: TransaccionToken[];

  @OneToMany(() => TransaccionToken, (t) => t.receptor)
  transaccionesRecibidas!: TransaccionToken[];

  @OneToMany(() => PeticionSecreta, (p) => p.creador)
  peticionesCreadas!: PeticionSecreta[];

  @OneToMany(() => PeticionSecreta, (p) => p.destinatario)
  peticionesRecibidas!: PeticionSecreta[];

  @OneToMany(() => MensajeChat, (m) => m.emisor)
  mensajesEnviados!: MensajeChat[];

  @OneToMany(() => MensajeChat, (m) => m.receptor)
  mensajesRecibidos!: MensajeChat[];

  @OneToMany(() => Pregunta, (p) => p.emisor)
  preguntasEnviadas!: Pregunta[];

  @OneToMany(() => Pregunta, (p) => p.receptor)
  preguntasRecibidas!: Pregunta[];

  @OneToMany(() => Tarea, (t) => t.creador)
  tareasCreadas!: Tarea[];

  @OneToMany(() => Tarea, (t) => t.asignadoA)
  tareasAsignadas!: Tarea[];

  @OneToMany(() => SolicitudMultimedia, (s) => s.solicitante)
  solicitudesEnviadas!: SolicitudMultimedia[];

  @OneToMany(() => SolicitudMultimedia, (s) => s.asignado)
  solicitudesAsignadas!: SolicitudMultimedia[];

  @OneToMany(() => Foto, (f) => f.usuario)
  fotos!: Foto[];

  @OneToMany(() => Playlist, (p) => p.creador)
  playlistsCreadas!: Playlist[];

  @OneToMany(() => JuegoDinamica, (j) => j.creador)
  juegosCreados!: JuegoDinamica[];

  @OneToMany(() => JuegoDinamica, (j) => j.destinatario)
  juegosRecibidos!: JuegoDinamica[];

  @OneToMany(() => HistorialJuego, (h) => h.jugador)
  historialJuegos!: HistorialJuego[];

  @OneToMany(() => CitaSalida, (c) => c.proponente)
  citasPropuestas!: CitaSalida[];

  @OneToMany(() => NotaPrivada, (n) => n.usuario)
  notasPrivadas!: NotaPrivada[];

  @OneToMany(() => NotaCompartida, (n) => n.autor)
  notasCompartidas!: NotaCompartida[];
}
