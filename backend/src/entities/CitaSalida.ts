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

@Entity("citas_salidas")
export class CitaSalida {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int" })
  parejaId!: number;

  @ManyToOne(() => Pareja, (pareja) => pareja.citas, { onDelete: "CASCADE" })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ name: "proponente_id", type: "int" })
  proponenteId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.citasPropuestas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "proponente_id" })
  proponente!: Usuario;

  @Column({ type: "varchar", length: 255 })
  titulo!: string;

  @Column({ type: "text", nullable: true })
  descripcion!: string | null;

  @Column({ name: "url_red_social", type: "varchar", length: 500, nullable: true })
  urlRedSocial!: string | null;

  @Column({ name: "fecha_propuesta", type: "timestamp", nullable: true })
  fechaPropuesta!: Date | null;

  @Column({ name: "costo_tokens", type: "int", default: 0 })
  costoTokens!: number;

  @Column({ type: "varchar", length: 50, default: "propuesta" })
  estado!: string;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;
}
