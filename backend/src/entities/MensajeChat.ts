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

  @Column({ type: "varchar", length: 255, default: "Sin título" })
  titulo!: string;

  @Column({ type: "text" })
  contenido!: string;

  /** borrador | enviado */
  @Column({ type: "varchar", length: 20, default: "enviado" })
  estado!: string;

  @Column({ type: "boolean", default: false })
  leido!: boolean;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;
}
