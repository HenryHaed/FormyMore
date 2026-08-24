import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Usuario } from "./Usuario";

@Entity("preguntas")
export class Pregunta {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "emisor_id", type: "int" })
  emisorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.preguntasEnviadas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "emisor_id" })
  emisor!: Usuario;

  @Column({ name: "receptor_id", type: "int" })
  receptorId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.preguntasRecibidas, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "receptor_id" })
  receptor!: Usuario;

  @Column({ name: "texto_pregunta", type: "text" })
  textoPregunta!: string;

  @Column({ name: "texto_respuesta", type: "text", nullable: true })
  textoRespuesta!: string | null;

  @Column({ type: "varchar", length: 50, default: "pendiente" })
  estado!: string;

  @CreateDateColumn({ name: "creado_en", type: "timestamp" })
  creadoEn!: Date;

  @Column({ name: "respondido_en", type: "timestamp", nullable: true })
  respondidoEn!: Date | null;
}
