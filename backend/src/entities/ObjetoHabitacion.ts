import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Pareja } from "./Pareja";
import { CatalogoObjeto } from "./CatalogoObjeto";

@Entity("objetos_habitacion")
export class ObjetoHabitacion {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int" })
  parejaId!: number;

  @ManyToOne(() => Pareja, (pareja) => pareja.objetosHabitacion, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ name: "objeto_catalogo_id", type: "int", nullable: true })
  objetoCatalogoId!: number | null;

  @ManyToOne(() => CatalogoObjeto, (catalogo) => catalogo.objetosHabitacion, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "objeto_catalogo_id" })
  objetoCatalogo!: CatalogoObjeto | null;

  @Column({ name: "url_imagen_objeto", type: "varchar", length: 500 })
  urlImagenObjeto!: string;

  @Column({ name: "tipo_accion", type: "varchar", length: 100 })
  tipoAccion!: string;

  @Column({ name: "etiqueta_dinamica", type: "varchar", length: 255, nullable: true })
  etiquetaDinamica!: string | null;

  @Column({ name: "posicion_x", type: "float" })
  posicionX!: number;

  @Column({ name: "posicion_y", type: "float" })
  posicionY!: number;

  @Column({ name: "z_index", type: "int", default: 1 })
  zIndex!: number;

  @Column({ type: "float", default: 1.0 })
  escala!: number;

  @Column({ type: "float", default: 0.0 })
  rotacion!: number;

  @Column({ type: "boolean", default: true })
  visible!: boolean;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @UpdateDateColumn({ name: "actualizado_en", type: "timestamp" })
  actualizadoEn!: Date;
}
