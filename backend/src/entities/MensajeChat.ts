import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Usuario } from "./Usuario";

@Entity("mensajes_chat")
export class MensajeChat {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "emisor_id", type: "int" })
  emisorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.mensajesEnviados, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "emisor_id" })
  emisor!: Usuario;

  @Column({ name: "receptor_id", type: "int" })
  receptorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.mensajesRecibidos, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "receptor_id" })
  receptor!: Usuario;

  @Column({ type: "text" })
  contenido!: string;

  @Column({ type: "boolean", default: false })
  leido!: boolean;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;
}
