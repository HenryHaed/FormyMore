import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { Foto } from "./Foto";
import { Usuario } from "./Usuario";

@Entity("fotos_desbloqueos")
@Unique(["fotoId", "usuarioId"])
export class FotoDesbloqueo {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "foto_id", type: "int" })
  fotoId!: number;

  @ManyToOne(() => Foto, { onDelete: "CASCADE" })
  @JoinColumn({ name: "foto_id" })
  foto!: Foto;

  @Column({ name: "usuario_id", type: "int" })
  usuarioId!: number;

  @ManyToOne(() => Usuario, { onDelete: "CASCADE" })
  @JoinColumn({ name: "usuario_id" })
  usuario!: Usuario;

  @Column({ name: "tokens_pagados", type: "int", default: 1 })
  tokensPagados!: number;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;
}
