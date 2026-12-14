import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { AlbumFoto } from "./AlbumFoto";
import { Usuario } from "./Usuario";

@Entity("fotos")
export class Foto {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "album_id", type: "int" })
  albumId!: number;

  @ManyToOne(() => AlbumFoto, (album) => album.fotos, { onDelete: "CASCADE" })
  @JoinColumn({ name: "album_id" })
  album!: AlbumFoto;

  @Column({ name: "usuario_id", type: "int" })
  usuarioId!: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.fotos, { onDelete: "CASCADE" })
  @JoinColumn({ name: "usuario_id" })
  usuario!: Usuario;

  /** Partner who receives the photo. */
  @Column({ name: "destinatario_id", type: "int", nullable: true })
  destinatarioId!: number | null;

  @ManyToOne(() => Usuario, { onDelete: "CASCADE" })
  @JoinColumn({ name: "destinatario_id" })
  destinatario!: Usuario;

  /** fotos | privadas */
  @Column({ type: "varchar", length: 20, default: "fotos" })
  categoria!: string;

  /** If true, recipient must pay 1 token to see clearly. */
  @Column({ name: "cobra_token", type: "boolean", default: false })
  cobraToken!: boolean;

  /** Storage key (never a public URL). */
  @Column({ name: "url_imagen", type: "varchar", length: 500 })
  urlImagen!: string;

  @Column({ name: "storage_key", type: "varchar", length: 500 })
  storageKey!: string;

  @Column({ type: "boolean", default: true })
  cifrada!: boolean;

  @Column({ name: "mime_type", type: "varchar", length: 100, default: "image/jpeg" })
  mimeType!: string;

  @Column({ name: "pie_de_foto", type: "varchar", length: 500, nullable: true })
  pieDeFoto!: string | null;

  @CreateDateColumn({ name: "subido_en", type: "timestamp" })
  subidoEn!: Date;
}
