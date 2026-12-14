import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Pareja } from "./Pareja";

@Entity("configuracion_habitacion")
export class ConfiguracionHabitacion {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int", unique: true })
  parejaId!: number;

  @OneToOne(() => Pareja, (pareja) => pareja.configuracionHabitacion, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ name: "url_imagen_fondo", type: "varchar", length: 500, nullable: true })
  urlImagenFondo!: string | null;

  @Column({
    name: "url_video_acuario",
    type: "varchar",
    length: 1000,
    nullable: true,
  })
  urlVideoAcuario!: string | null;

  @Column({ name: "estilo_cuarto", type: "varchar", length: 100, default: "retro_cyberpunk" })
  estiloCuarto!: string;

  @Column({ name: "modo_acuario_tiempo_espera", type: "int", default: 300 })
  modoAcuarioTiempoEspera!: number;

  @Column({ name: "musica_ambiente_activa", type: "boolean", default: true })
  musicaAmbienteActiva!: boolean;

  @Column({ name: "ancho_referencia", type: "int", default: 1920 })
  anchoReferencia!: number;

  @Column({ name: "alto_referencia", type: "int", default: 1080 })
  altoReferencia!: number;

  @UpdateDateColumn({ name: "actualizado_en", type: "timestamp" })
  actualizadoEn!: Date;
}
