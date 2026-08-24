import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { ObjetoHabitacion } from "./ObjetoHabitacion";

@Entity("catalogo_objetos")
export class CatalogoObjeto {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 255 })
  nombre!: string;

  @Column({ name: "url_imagen_defecto", type: "varchar", length: 500 })
  urlImagenDefecto!: string;

  @Column({ name: "tipo_accion_defecto", type: "varchar", length: 100 })
  tipoAccionDefecto!: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  descripcion!: string | null;

  @OneToMany(() => ObjetoHabitacion, (objeto) => objeto.objetoCatalogo)
  objetosHabitacion!: ObjetoHabitacion[];
}
