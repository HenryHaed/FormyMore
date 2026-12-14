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

@Entity("recomendaciones_peliculas")
export class RecomendacionPelicula {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int" })
  parejaId!: number;

  @ManyToOne(() => Pareja, { onDelete: "CASCADE" })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ name: "recomendado_por_id", type: "int" })
  recomendadoPorId!: number;

  @ManyToOne(() => Usuario, { onDelete: "CASCADE" })
  @JoinColumn({ name: "recomendado_por_id" })
  recomendadoPor!: Usuario;

  @Column({ name: "tmdb_id", type: "int" })
  tmdbId!: number;

  @Column({ type: "varchar", length: 255 })
  titulo!: string;

  @Column({ type: "text", nullable: true })
  sinopsis!: string | null;

  @Column({ name: "url_poster", type: "varchar", length: 500, nullable: true })
  urlPoster!: string | null;

  @Column({ type: "int", nullable: true })
  anio!: number | null;

  @Column({ type: "varchar", length: 50, default: "propuesta" })
  estado!: string;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;
}
