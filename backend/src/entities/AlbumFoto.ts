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
import { Foto } from "./Foto";

@Entity("albumes_fotos")
export class AlbumFoto {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "pareja_id", type: "int" })
  parejaId!: number;

  @ManyToOne(() => Pareja, (pareja) => pareja.albumes, { onDelete: "CASCADE" })
  @JoinColumn({ name: "pareja_id" })
  pareja!: Pareja;

  @Column({ type: "varchar", length: 255 })
  titulo!: string;

  @Column({ name: "es_privado", type: "boolean", default: false })
  esPrivado!: boolean;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @OneToMany(() => Foto, (foto) => foto.album)
  fotos!: Foto[];
}
